"""Voolua – main FastAPI app."""
from __future__ import annotations

import logging
import os
import secrets
import string
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient

from auth_utils import (
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    decode_token,
    extract_token,
    get_current_user,
    hash_password,
    set_auth_cookies,
    verify_password,
)
from models import (
    ChangePasswordIn,
    Goal,
    GoalIn,
    GoalProgressIn,
    GoalUpdate,
    Group,
    GroupIn,
    InviteOut,
    LoginIn,
    Message,
    MessageIn,
    RegisterIn,
    UpdateProfileIn,
    UserPublic,
    VoteIn,
    _now,
    _uid,
)

# --------------------------- Setup --------------------------- #
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("voolua")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="Voolua API")
api = APIRouter(prefix="/api")

# --------------------------- Helpers --------------------------- #
def today_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def level_for_xp(xp: int) -> tuple[int, int, int]:
    """Returns (level, xp_in_level, xp_required_for_next).
    Formula: level n requires 500 + (n-1)*100 XP.
    """
    level = 1
    remaining = xp
    while True:
        needed = 500 + (level - 1) * 100
        if remaining < needed:
            return level, remaining, needed
        remaining -= needed
        level += 1


def public_user(doc: dict) -> dict:
    doc = {k: v for k, v in doc.items() if k not in ("_id", "password_hash")}
    return doc


def gen_invite_code() -> str:
    return "INV-" + "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))


async def ensure_goal_for_today(goal: dict) -> dict:
    """If progress_date != today, reset progress (daily targets)."""
    today = today_str()
    if goal.get("progress_date") != today:
        await db.goals.update_one(
            {"id": goal["id"]},
            {"$set": {"progress": 0, "completed": False, "completed_at": None, "progress_date": today}},
        )
        goal["progress"] = 0
        goal["completed"] = False
        goal["completed_at"] = None
        goal["progress_date"] = today
    return goal


async def update_streak_on_completion(user: dict) -> dict:
    today = today_str()
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")
    last = user.get("last_active_date")
    if last == today:
        return user
    new_streak = user.get("streak", 0) + 1 if last == yesterday else 1
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"streak": new_streak, "last_active_date": today}},
    )
    user["streak"] = new_streak
    user["last_active_date"] = today
    return user


# --------------------------- Auth Endpoints --------------------------- #
@api.post("/auth/register")
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="E-mail já cadastrado")
    user_doc = {
        "id": _uid(),
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "avatar": payload.avatar,
        "role": "user",
        "level": 1,
        "xp_total": 0,
        "streak": 0,
        "last_active_date": None,
        "created_at": _now(),
    }
    await db.users.insert_one(user_doc)
    access = create_access_token(user_doc["id"], email)
    refresh = create_refresh_token(user_doc["id"])
    set_auth_cookies(response, access, refresh)
    pub = public_user(user_doc)
    return {"user": pub, "access_token": access, "refresh_token": refresh}


@api.post("/auth/login")
async def login(payload: LoginIn, response: Response, request: Request):
    email = payload.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"

    # Brute force check
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        locked_until_iso = attempt.get("locked_until")
        if locked_until_iso:
            locked_until = datetime.fromisoformat(locked_until_iso)
            if datetime.now(timezone.utc) < locked_until:
                raise HTTPException(status_code=429, detail="Muitas tentativas. Tente novamente em 15min.")
            await db.login_attempts.delete_one({"identifier": identifier})

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {
                "$inc": {"count": 1},
                "$set": {
                    "locked_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                    "updated_at": _now(),
                },
            },
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="E-mail ou senha incorretos")

    await db.login_attempts.delete_one({"identifier": identifier})
    access = create_access_token(user["id"], email)
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return {"user": public_user(user), "access_token": access, "refresh_token": refresh}


@api.post("/auth/logout")
async def logout(response: Response, user: dict = Depends(get_current_user)):
    clear_auth_cookies(response)
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@api.post("/auth/refresh")
async def refresh_token_endpoint(request: Request, response: Response):
    rt = request.cookies.get("refresh_token")
    if not rt:
        # accept body fallback
        try:
            body = await request.json()
            rt = body.get("refresh_token")
        except Exception:
            rt = None
    if not rt:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = decode_token(rt)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type")
    user_id = payload["sub"]
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    access = create_access_token(user["id"], user["email"])
    new_refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, new_refresh)
    return {"access_token": access, "refresh_token": new_refresh}


# --------------------------- Users / Profile --------------------------- #
@api.patch("/users/me")
async def update_me(payload: UpdateProfileIn, user: dict = Depends(get_current_user)):
    update: dict = {}
    if payload.name is not None:
        update["name"] = payload.name.strip()
    if payload.avatar is not None:
        update["avatar"] = payload.avatar
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return updated


@api.post("/users/me/password")
async def change_password(payload: ChangePasswordIn, user: dict = Depends(get_current_user)):
    full = await db.users.find_one({"id": user["id"]})
    if not full or not verify_password(payload.current_password, full["password_hash"]):
        raise HTTPException(status_code=400, detail="Senha atual incorreta")
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": hash_password(payload.new_password)}})
    return {"ok": True}


@api.delete("/users/me")
async def delete_me(user: dict = Depends(get_current_user)):
    await db.users.delete_one({"id": user["id"]})
    await db.goals.delete_many({"user_id": user["id"]})
    await db.messages.delete_many({"user_id": user["id"]})
    await db.groups.update_many({}, {"$pull": {"members": user["id"]}})
    return {"ok": True}


@api.get("/users/export")
async def export_data(user: dict = Depends(get_current_user)):
    goals = await db.goals.find({"user_id": user["id"]}, {"_id": 0}).to_list(1000)
    return {"user": user, "goals": goals}


@api.get("/users/ranking")
async def ranking(user: dict = Depends(get_current_user)):
    docs = (
        await db.users.find({}, {"_id": 0, "password_hash": 0})
        .sort("xp_total", -1)
        .to_list(200)
    )
    result = []
    my_pos = None
    for i, u in enumerate(docs):
        entry = {
            "position": i + 1,
            "id": u["id"],
            "name": u["name"],
            "avatar": u.get("avatar"),
            "level": u.get("level", 1),
            "xp_total": u.get("xp_total", 0),
            "streak": u.get("streak", 0),
        }
        if u["id"] == user["id"]:
            my_pos = i + 1
        result.append(entry)
    return {"ranking": result[:50], "my_position": my_pos, "total_users": len(docs)}


@api.get("/users/me/stats")
async def my_stats(user: dict = Depends(get_current_user)):
    total_users = await db.users.count_documents({})
    higher = await db.users.count_documents({"xp_total": {"$gt": user.get("xp_total", 0)}})
    my_pos = higher + 1
    groups_count = await db.groups.count_documents({"members": user["id"]})

    goals_today = await db.goals.find({"user_id": user["id"], "active": True}).to_list(200)
    today = today_str()
    completed_today = 0
    total_today = 0
    for g in goals_today:
        if g.get("progress_date") != today:
            total_today += 1  # not yet started today counts
        else:
            total_today += 1
            if g.get("completed"):
                completed_today += 1

    # XP daily history (14 days)
    end = datetime.now(timezone.utc)
    days: list[dict] = []
    for i in range(13, -1, -1):
        d = (end - timedelta(days=i)).strftime("%Y-%m-%d")
        days.append({"date": d, "xp": 0, "completed": 0})
    xp_logs = await db.xp_logs.find({"user_id": user["id"]}, {"_id": 0}).to_list(2000)
    by_day = {d["date"]: d for d in days}
    for log in xp_logs:
        ds = log.get("date")
        if ds in by_day:
            by_day[ds]["xp"] += int(log.get("xp", 0))
            by_day[ds]["completed"] += int(log.get("completed", 0))
    level, xp_in_level, xp_required = level_for_xp(user.get("xp_total", 0))

    return {
        "total_users": total_users,
        "my_position": my_pos,
        "groups_count": groups_count,
        "completed_today": completed_today,
        "total_today": total_today,
        "xp_today": sum(d["xp"] for d in days if d["date"] == today),
        "daily": days,
        "level": level,
        "xp_in_level": xp_in_level,
        "xp_required": xp_required,
    }


# --------------------------- Goals --------------------------- #
@api.get("/goals")
async def list_goals(user: dict = Depends(get_current_user)):
    docs = await db.goals.find({"user_id": user["id"], "active": True}, {"_id": 0}).sort("created_at", 1).to_list(200)
    refreshed = []
    for g in docs:
        refreshed.append(await ensure_goal_for_today(g))
    return refreshed


@api.post("/goals")
async def create_goal(payload: GoalIn, user: dict = Depends(get_current_user)):
    goal = Goal(
        user_id=user["id"],
        name=payload.name,
        description=payload.description or "",
        target=payload.target,
        color=payload.color,
        icon=payload.icon,
        xp_reward=payload.xp_reward,
        progress_date=today_str(),
    )
    doc = goal.model_dump()
    await db.goals.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/goals/{goal_id}")
async def update_goal(goal_id: str, payload: GoalUpdate, user: dict = Depends(get_current_user)):
    g = await db.goals.find_one({"id": goal_id, "user_id": user["id"]})
    if not g:
        raise HTTPException(status_code=404, detail="Meta não encontrada")
    upd = {k: v for k, v in payload.model_dump().items() if v is not None}
    if upd:
        await db.goals.update_one({"id": goal_id}, {"$set": upd})
    res = await db.goals.find_one({"id": goal_id}, {"_id": 0})
    return res


@api.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str, user: dict = Depends(get_current_user)):
    res = await db.goals.delete_one({"id": goal_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Meta não encontrada")
    return {"ok": True}


@api.post("/goals/{goal_id}/progress")
async def add_progress(goal_id: str, payload: GoalProgressIn, user: dict = Depends(get_current_user)):
    g = await db.goals.find_one({"id": goal_id, "user_id": user["id"]})
    if not g:
        raise HTTPException(status_code=404, detail="Meta não encontrada")
    g = await ensure_goal_for_today(g)
    if g.get("completed"):
        return {**{k: v for k, v in g.items() if k != "_id"}, "xp_gained": 0}

    new_progress = min(g["target"], g.get("progress", 0) + payload.delta)
    completed_now = new_progress >= g["target"]
    xp_gained = 0
    update = {"progress": new_progress, "progress_date": today_str()}
    if completed_now:
        update["completed"] = True
        update["completed_at"] = _now()
        xp_gained = g["xp_reward"]
    await db.goals.update_one({"id": goal_id}, {"$set": update})

    if xp_gained > 0:
        new_xp_total = user.get("xp_total", 0) + xp_gained
        level, _, _ = level_for_xp(new_xp_total)
        await db.users.update_one(
            {"id": user["id"]},
            {"$set": {"xp_total": new_xp_total, "level": level}},
        )
        await db.xp_logs.insert_one(
            {
                "id": _uid(),
                "user_id": user["id"],
                "goal_id": goal_id,
                "xp": xp_gained,
                "completed": 1,
                "date": today_str(),
                "created_at": _now(),
            }
        )
        # streak update
        full_user = await db.users.find_one({"id": user["id"]}, {"_id": 0})
        await update_streak_on_completion(full_user)

    final = await db.goals.find_one({"id": goal_id}, {"_id": 0})
    return {**final, "xp_gained": xp_gained}


@api.post("/goals/{goal_id}/uncomplete")
async def uncomplete_goal(goal_id: str, user: dict = Depends(get_current_user)):
    """Reset today's progress (does not refund XP)."""
    g = await db.goals.find_one({"id": goal_id, "user_id": user["id"]})
    if not g:
        raise HTTPException(status_code=404, detail="Meta não encontrada")
    await db.goals.update_one(
        {"id": goal_id},
        {"$set": {"progress": 0, "completed": False, "completed_at": None, "progress_date": today_str()}},
    )
    res = await db.goals.find_one({"id": goal_id}, {"_id": 0})
    return res


# --------------------------- Groups --------------------------- #
@api.get("/groups")
async def list_groups(user: dict = Depends(get_current_user)):
    docs = await db.groups.find({"members": user["id"]}, {"_id": 0}).to_list(200)
    out = []
    for g in docs:
        out.append({**g, "is_admin": g["owner_id"] == user["id"], "members_count": len(g.get("members", []))})
    return out


@api.post("/groups")
async def create_group(payload: GroupIn, user: dict = Depends(get_current_user)):
    group = Group(
        name=payload.name,
        description=payload.description or "",
        category=payload.category,
        owner_id=user["id"],
        members=[user["id"]],
    )
    doc = group.model_dump()
    await db.groups.insert_one(doc)
    doc.pop("_id", None)
    return {**doc, "is_admin": True, "members_count": 1}


@api.get("/groups/{group_id}")
async def get_group(group_id: str, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id}, {"_id": 0})
    if not g or user["id"] not in g.get("members", []):
        raise HTTPException(status_code=404, detail="Grupo não encontrado")
    members = await db.users.find(
        {"id": {"$in": g["members"]}}, {"_id": 0, "password_hash": 0}
    ).to_list(200)
    return {
        **g,
        "is_admin": g["owner_id"] == user["id"],
        "members_count": len(g["members"]),
        "members_details": members,
    }


@api.delete("/groups/{group_id}")
async def delete_group(group_id: str, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id})
    if not g or g["owner_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    await db.groups.delete_one({"id": group_id})
    await db.messages.delete_many({"group_id": group_id})
    await db.invites.delete_many({"group_id": group_id})
    return {"ok": True}


@api.post("/groups/{group_id}/leave")
async def leave_group(group_id: str, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id})
    if not g:
        raise HTTPException(status_code=404, detail="Grupo não encontrado")
    if g["owner_id"] == user["id"]:
        raise HTTPException(status_code=400, detail="Dono não pode sair. Exclua o grupo.")
    await db.groups.update_one({"id": group_id}, {"$pull": {"members": user["id"]}})
    return {"ok": True}


# --------------------------- Invites --------------------------- #
@api.get("/groups/{group_id}/invites")
async def list_invites(group_id: str, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id})
    if not g or user["id"] not in g.get("members", []):
        raise HTTPException(status_code=404, detail="Grupo não encontrado")
    docs = await db.invites.find({"group_id": group_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return docs


@api.post("/groups/{group_id}/invites")
async def create_invite(group_id: str, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id})
    if not g or user["id"] not in g.get("members", []):
        raise HTTPException(status_code=404, detail="Grupo não encontrado")
    invite = {
        "id": _uid(),
        "code": gen_invite_code(),
        "group_id": group_id,
        "created_by": user["id"],
        "used": False,
        "used_by": None,
        "created_at": _now(),
    }
    await db.invites.insert_one(invite)
    invite.pop("_id", None)
    return invite


@api.post("/invites/{code}/accept")
async def accept_invite(code: str, user: dict = Depends(get_current_user)):
    inv = await db.invites.find_one({"code": code})
    if not inv:
        raise HTTPException(status_code=404, detail="Convite inválido")
    g = await db.groups.find_one({"id": inv["group_id"]})
    if not g:
        raise HTTPException(status_code=404, detail="Grupo não existe mais")
    if user["id"] in g.get("members", []):
        return {"group_id": g["id"], "already_member": True}
    await db.groups.update_one({"id": g["id"]}, {"$addToSet": {"members": user["id"]}})
    # mark used only once (single-use)
    if not inv.get("used"):
        await db.invites.update_one({"id": inv["id"]}, {"$set": {"used": True, "used_by": user["id"]}})
    return {"group_id": g["id"], "already_member": False}


@api.get("/invites/{code}")
async def get_invite_info(code: str):
    inv = await db.invites.find_one({"code": code}, {"_id": 0})
    if not inv:
        raise HTTPException(status_code=404, detail="Convite inválido")
    g = await db.groups.find_one({"id": inv["group_id"]}, {"_id": 0})
    return {
        "code": code,
        "group": {"id": g["id"], "name": g["name"], "description": g.get("description", ""), "members_count": len(g.get("members", []))} if g else None,
        "used": inv.get("used", False),
    }


# --------------------------- Chat / Messages --------------------------- #
@api.get("/groups/{group_id}/messages")
async def list_messages(group_id: str, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id})
    if not g or user["id"] not in g.get("members", []):
        raise HTTPException(status_code=404, detail="Grupo não encontrado")
    docs = await db.messages.find({"group_id": group_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return docs


@api.post("/groups/{group_id}/messages")
async def send_message(group_id: str, payload: MessageIn, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id})
    if not g or user["id"] not in g.get("members", []):
        raise HTTPException(status_code=404, detail="Grupo não encontrado")
    if not (payload.text or payload.image):
        raise HTTPException(status_code=400, detail="Mensagem vazia")
    proof_goal_name = None
    is_proof = False
    if payload.proof_goal_id:
        goal = await db.goals.find_one({"id": payload.proof_goal_id, "user_id": user["id"]}, {"_id": 0})
        if goal:
            proof_goal_name = goal["name"]
            is_proof = True
    msg = Message(
        group_id=group_id,
        user_id=user["id"],
        user_name=user["name"],
        user_avatar=user.get("avatar"),
        text=payload.text,
        image=payload.image,
        proof_goal_id=payload.proof_goal_id if is_proof else None,
        proof_goal_name=proof_goal_name,
        is_proof=is_proof,
    )
    doc = msg.model_dump()
    await db.messages.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.post("/groups/{group_id}/messages/{message_id}/vote")
async def vote_message(group_id: str, message_id: str, payload: VoteIn, user: dict = Depends(get_current_user)):
    g = await db.groups.find_one({"id": group_id})
    if not g or user["id"] not in g.get("members", []):
        raise HTTPException(status_code=404, detail="Grupo não encontrado")
    msg = await db.messages.find_one({"id": message_id, "group_id": group_id})
    if not msg or not msg.get("is_proof"):
        raise HTTPException(status_code=400, detail="Apenas provas podem ser votadas")
    if msg["user_id"] == user["id"]:
        raise HTTPException(status_code=400, detail="Não pode votar na própria prova")
    # remove previous vote
    await db.messages.update_one(
        {"id": message_id},
        {"$pull": {"votes_up": user["id"], "votes_down": user["id"]}},
    )
    field = "votes_up" if payload.value > 0 else "votes_down"
    await db.messages.update_one({"id": message_id}, {"$addToSet": {field: user["id"]}})
    updated = await db.messages.find_one({"id": message_id}, {"_id": 0})

    # decision: at least 3 votes total, majority decides
    total_up = len(updated.get("votes_up", []))
    total_down = len(updated.get("votes_down", []))
    decision = None
    if total_up + total_down >= 3:
        if total_up > total_down:
            decision = True
        elif total_down > total_up:
            decision = False
    if decision != updated.get("approved"):
        await db.messages.update_one({"id": message_id}, {"$set": {"approved": decision}})
        # if newly approved -> bonus XP to author
        if decision is True and updated.get("approved") is not True:
            author = await db.users.find_one({"id": updated["user_id"]})
            if author:
                bonus = 50
                new_xp = author.get("xp_total", 0) + bonus
                level, _, _ = level_for_xp(new_xp)
                await db.users.update_one({"id": author["id"]}, {"$set": {"xp_total": new_xp, "level": level}})
                await db.xp_logs.insert_one({
                    "id": _uid(),
                    "user_id": author["id"],
                    "goal_id": updated.get("proof_goal_id"),
                    "xp": bonus,
                    "completed": 0,
                    "date": today_str(),
                    "created_at": _now(),
                    "kind": "bonus_vote",
                })
        updated = await db.messages.find_one({"id": message_id}, {"_id": 0})
    return updated


# --------------------------- Health / Root --------------------------- #
@api.get("/")
async def root():
    return {"app": "Voolua API", "status": "ok"}


@api.get("/health")
async def health():
    return {"status": "ok", "time": _now()}


# --------------------------- Wiring --------------------------- #
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.goals.create_index("user_id")
    await db.goals.create_index("id", unique=True)
    await db.groups.create_index("id", unique=True)
    await db.groups.create_index("members")
    await db.invites.create_index("code", unique=True)
    await db.invites.create_index("group_id")
    await db.messages.create_index("group_id")
    await db.messages.create_index("created_at")
    await db.xp_logs.create_index("user_id")
    await db.login_attempts.create_index("identifier")

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@voolua.app").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Voolua@2026")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one(
            {
                "id": _uid(),
                "name": "Admin Voolua",
                "email": admin_email,
                "password_hash": hash_password(admin_password),
                "avatar": None,
                "role": "admin",
                "level": 1,
                "xp_total": 0,
                "streak": 0,
                "last_active_date": None,
                "created_at": _now(),
            }
        )
        logger.info("Seeded admin user %s", admin_email)
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}}
        )


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
