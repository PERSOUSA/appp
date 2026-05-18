"""Voolua backend API – end-to-end pytest suite.

Covers auth (register/login/me/refresh/logout), users (stats/ranking/profile/password/export),
goals CRUD + progress + XP, groups CRUD + invites + chat + voting (+50 XP bonus).
All assertions verify both status code and response body. Mongo `_id` must NEVER leak.
"""
from __future__ import annotations

import os
import time
import uuid

import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@voolua.app"
ADMIN_PASSWORD = "Voolua@2026"


# --------------------------- Fixtures --------------------------- #
@pytest.fixture(scope="session")
def admin_session() -> requests.Session:
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    body = r.json()
    assert "access_token" in body and "user" in body
    s.headers["Authorization"] = f"Bearer {body['access_token']}"
    s.user = body["user"]  # type: ignore[attr-defined]
    s.access_token = body["access_token"]  # type: ignore[attr-defined]
    return s


def _make_user_session(prefix: str = "TEST") -> requests.Session:
    suffix = uuid.uuid4().hex[:8]
    email = f"{prefix.lower()}_{suffix}@voolua-test.com"
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(
        f"{API}/auth/register",
        json={"name": f"TEST {suffix}", "email": email, "password": "Test@12345"},
    )
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    body = r.json()
    s.headers["Authorization"] = f"Bearer {body['access_token']}"
    s.user = body["user"]  # type: ignore[attr-defined]
    s.email = email  # type: ignore[attr-defined]
    s.access_token = body["access_token"]  # type: ignore[attr-defined]
    return s


@pytest.fixture(scope="session")
def user_a() -> requests.Session:
    return _make_user_session("USERA")


@pytest.fixture(scope="session")
def user_b() -> requests.Session:
    return _make_user_session("USERB")


@pytest.fixture(scope="session")
def user_c() -> requests.Session:
    return _make_user_session("USERC")


@pytest.fixture(scope="session")
def user_d() -> requests.Session:
    return _make_user_session("USERD")


def _no_mongo_id(payload):
    """Recursively ensures no `_id` key exists in a JSON payload."""
    if isinstance(payload, dict):
        assert "_id" not in payload, f"Mongo _id leaked: {payload}"
        for v in payload.values():
            _no_mongo_id(v)
    elif isinstance(payload, list):
        for v in payload:
            _no_mongo_id(v)


# --------------------------- Health --------------------------- #
class TestHealth:
    def test_health(self):
        r = requests.get(f"{API}/health")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"


# --------------------------- Auth --------------------------- #
class TestAuth:
    def test_admin_login_ok(self, admin_session):
        assert admin_session.user["email"] == ADMIN_EMAIL  # type: ignore[attr-defined]
        assert "password_hash" not in admin_session.user  # type: ignore[attr-defined]

    def test_register_then_login_then_me(self):
        sess = _make_user_session("REGFLOW")
        # Login again with same email/password
        r = requests.post(
            f"{API}/auth/login",
            json={"email": sess.email, "password": "Test@12345"},  # type: ignore[attr-defined]
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["user"]["email"] == sess.email  # type: ignore[attr-defined]
        assert "password_hash" not in body["user"]
        _no_mongo_id(body)
        token = body["access_token"]

        # /me with Bearer
        rme = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert rme.status_code == 200
        me = rme.json()
        assert me["email"] == sess.email  # type: ignore[attr-defined]
        assert "password_hash" not in me
        _no_mongo_id(me)

    def test_register_duplicate_email_400(self, user_a):
        r = requests.post(
            f"{API}/auth/register",
            json={"name": "Dup", "email": user_a.email, "password": "Test@12345"},  # type: ignore[attr-defined]
        )
        assert r.status_code == 400

    def test_login_wrong_password_401(self, user_a):
        r = requests.post(
            f"{API}/auth/login",
            json={"email": user_a.email, "password": "WrongPass!"},  # type: ignore[attr-defined]
        )
        assert r.status_code == 401

    def test_me_no_token_401(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_refresh_with_body(self, user_a):
        # Login to get refresh token in body
        r = requests.post(
            f"{API}/auth/login",
            json={"email": user_a.email, "password": "Test@12345"},  # type: ignore[attr-defined]
        )
        assert r.status_code == 200
        refresh = r.json()["refresh_token"]
        rr = requests.post(f"{API}/auth/refresh", json={"refresh_token": refresh})
        assert rr.status_code == 200, rr.text
        body = rr.json()
        assert "access_token" in body and "refresh_token" in body

    def test_logout_ok(self, user_a):
        # logout requires auth
        s = requests.Session()
        s.headers.update({"Authorization": f"Bearer {user_a.access_token}"})  # type: ignore[attr-defined]
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200
        assert r.json().get("ok") is True


# --------------------------- Users / Profile --------------------------- #
class TestUsers:
    def test_update_profile(self, user_a):
        r = user_a.patch(f"{API}/users/me", json={"name": "USERA Updated"})
        assert r.status_code == 200
        body = r.json()
        assert body["name"] == "USERA Updated"
        _no_mongo_id(body)

    def test_change_password_wrong_current(self, user_a):
        r = user_a.post(
            f"{API}/users/me/password",
            json={"current_password": "WRONG", "new_password": "NewPass@123"},
        )
        assert r.status_code == 400

    def test_change_password_then_revert(self, user_a):
        # Change
        r = user_a.post(
            f"{API}/users/me/password",
            json={"current_password": "Test@12345", "new_password": "NewPass@123"},
        )
        assert r.status_code == 200
        # Verify login with new password
        r2 = requests.post(f"{API}/auth/login", json={"email": user_a.email, "password": "NewPass@123"})  # type: ignore[attr-defined]
        assert r2.status_code == 200
        # Revert
        r3 = user_a.post(
            f"{API}/users/me/password",
            json={"current_password": "NewPass@123", "new_password": "Test@12345"},
        )
        assert r3.status_code == 200

    def test_export_data(self, user_a):
        r = user_a.get(f"{API}/users/export")
        assert r.status_code == 200
        body = r.json()
        assert "user" in body and "goals" in body
        assert "password_hash" not in body["user"]
        _no_mongo_id(body)

    def test_ranking(self, user_a):
        r = user_a.get(f"{API}/users/ranking")
        assert r.status_code == 200
        body = r.json()
        assert "ranking" in body and isinstance(body["ranking"], list)
        assert "my_position" in body
        if body["ranking"]:
            assert body["ranking"][0]["position"] == 1

    def test_stats_structure(self, user_a):
        r = user_a.get(f"{API}/users/me/stats")
        assert r.status_code == 200
        body = r.json()
        for key in ["level", "xp_in_level", "xp_required", "my_position", "groups_count", "daily", "completed_today", "xp_today"]:
            assert key in body, f"missing {key}"
        assert isinstance(body["daily"], list) and len(body["daily"]) == 14


# --------------------------- Goals --------------------------- #
class TestGoals:
    def test_goal_crud_and_progress(self, user_b):
        # Create
        r = user_b.post(
            f"{API}/goals",
            json={"name": "TEST Drink Water", "target": 2, "color": "blue", "icon": "droplet", "xp_reward": 50},
        )
        assert r.status_code == 200, r.text
        goal = r.json()
        gid = goal["id"]
        assert goal["name"] == "TEST Drink Water"
        assert goal["target"] == 2
        _no_mongo_id(goal)

        # List
        rl = user_b.get(f"{API}/goals")
        assert rl.status_code == 200
        assert any(g["id"] == gid for g in rl.json())

        # Patch
        rp = user_b.patch(f"{API}/goals/{gid}", json={"name": "TEST Drink Water v2"})
        assert rp.status_code == 200
        assert rp.json()["name"] == "TEST Drink Water v2"

        # User XP before
        me_before = user_b.get(f"{API}/auth/me").json()
        xp_before = me_before.get("xp_total", 0)

        # Progress +1 (not yet completed)
        rprog1 = user_b.post(f"{API}/goals/{gid}/progress", json={"delta": 1})
        assert rprog1.status_code == 200
        b1 = rprog1.json()
        assert b1["progress"] == 1 and b1["completed"] is False
        assert b1["xp_gained"] == 0

        # Progress +1 (completes)
        rprog2 = user_b.post(f"{API}/goals/{gid}/progress", json={"delta": 1})
        assert rprog2.status_code == 200
        b2 = rprog2.json()
        assert b2["completed"] is True
        assert b2["xp_gained"] == 50

        # XP updated on user
        me_after = user_b.get(f"{API}/auth/me").json()
        assert me_after["xp_total"] == xp_before + 50
        assert me_after.get("streak", 0) >= 1

        # Delete
        rd = user_b.delete(f"{API}/goals/{gid}")
        assert rd.status_code == 200

        # 404 on missing
        rgone = user_b.delete(f"{API}/goals/{gid}")
        assert rgone.status_code == 404


# --------------------------- Groups / Invites / Chat / Vote --------------------------- #
class TestGroupsAndChat:
    def test_full_group_flow(self, user_a, user_b, user_c, user_d):
        # User A creates group
        r = user_a.post(f"{API}/groups", json={"name": "TEST Squad", "description": "test", "category": "rotina"})
        assert r.status_code == 200, r.text
        group = r.json()
        gid = group["id"]
        assert group["is_admin"] is True
        assert group["members_count"] == 1
        _no_mongo_id(group)

        # List groups for A includes it
        rl = user_a.get(f"{API}/groups")
        assert rl.status_code == 200
        assert any(g["id"] == gid for g in rl.json())

        # GET group as A
        rg = user_a.get(f"{API}/groups/{gid}")
        assert rg.status_code == 200
        assert "members_details" in rg.json()

        # B not member -> 404
        r404 = user_b.get(f"{API}/groups/{gid}")
        assert r404.status_code == 404

        # Create invite
        ri = user_a.post(f"{API}/groups/{gid}/invites")
        assert ri.status_code == 200
        invite = ri.json()
        assert invite["code"].startswith("INV-")
        code = invite["code"]

        # Public invite info (no auth)
        rinfo = requests.get(f"{API}/invites/{code}")
        assert rinfo.status_code == 200
        info = rinfo.json()
        assert info["group"]["id"] == gid

        # B/C/D accept (need 3 voters distinct from author A for proof)
        for s in (user_b, user_c, user_d):
            ra = s.post(f"{API}/invites/{code}/accept")
            assert ra.status_code == 200, ra.text
            assert ra.json()["group_id"] == gid

        # Empty message rejected
        rempty = user_a.post(f"{API}/groups/{gid}/messages", json={})
        assert rempty.status_code == 400

        # Plain message
        rm = user_a.post(f"{API}/groups/{gid}/messages", json={"text": "Hello squad"})
        assert rm.status_code == 200
        m = rm.json()
        assert m["text"] == "Hello squad" and m["is_proof"] is False

        # B sends a proof tied to one of B's goals (create a goal first)
        rgoal = user_b.post(f"{API}/goals", json={"name": "TEST Run", "target": 1, "color": "green", "icon": "flame", "xp_reward": 80})
        gid_b = rgoal.json()["id"]
        rproof = user_b.post(
            f"{API}/groups/{gid}/messages",
            json={"text": "Did 5k", "image": "data:image/png;base64,iVBORw0KGgo=", "proof_goal_id": gid_b},
        )
        assert rproof.status_code == 200
        proof = rproof.json()
        assert proof["is_proof"] is True
        assert proof["proof_goal_name"] == "TEST Run"
        msg_id = proof["id"]

        # B cannot vote on own proof
        rv_self = user_b.post(f"{API}/groups/{gid}/messages/{msg_id}/vote", json={"value": 1})
        assert rv_self.status_code == 400

        # A, C, D each upvote -> 3 votes, all up -> approved=True, +50 XP to B
        b_before = user_b.get(f"{API}/auth/me").json()
        xp_before = b_before.get("xp_total", 0)

        for s in (user_a, user_c, user_d):
            rv = s.post(f"{API}/groups/{gid}/messages/{msg_id}/vote", json={"value": 1})
            assert rv.status_code == 200, rv.text

        final = rv.json()
        assert final["approved"] is True
        assert len(final.get("votes_up", [])) == 3

        b_after = user_b.get(f"{API}/auth/me").json()
        assert b_after["xp_total"] == xp_before + 50

        # Messages listing returns chronological list
        rml = user_a.get(f"{API}/groups/{gid}/messages")
        assert rml.status_code == 200
        msgs = rml.json()
        assert len(msgs) >= 2
        _no_mongo_id(msgs)

        # Cleanup: delete group (only owner)
        rdel = user_a.delete(f"{API}/groups/{gid}")
        assert rdel.status_code == 200
