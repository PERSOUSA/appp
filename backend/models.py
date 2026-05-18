"""Pydantic models for Voolua API."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _uid() -> str:
    return str(uuid.uuid4())


# ----------------------- Users ----------------------- #
class UserPublic(BaseModel):
    id: str
    name: str
    email: EmailStr
    avatar: Optional[str] = None
    role: str = "user"
    level: int = 1
    xp_total: int = 0
    streak: int = 0
    last_active_date: Optional[str] = None
    created_at: str = Field(default_factory=_now)


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: EmailStr
    password: str = Field(min_length=6, max_length=120)
    avatar: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UpdateProfileIn(BaseModel):
    name: Optional[str] = None
    avatar: Optional[str] = None


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6, max_length=120)


# ----------------------- Goals ----------------------- #
GOAL_COLORS = {"green", "blue", "purple", "pink"}
GOAL_ICONS = {"dumbbell", "book", "droplet", "clock", "target", "flame", "brain", "heart"}


class GoalIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    description: Optional[str] = ""
    target: int = Field(ge=1, default=1)
    color: str = "green"
    icon: str = "target"
    xp_reward: int = Field(ge=10, le=500, default=90)


class GoalUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    target: Optional[int] = None
    color: Optional[str] = None
    icon: Optional[str] = None
    xp_reward: Optional[int] = None
    active: Optional[bool] = None


class Goal(BaseModel):
    id: str = Field(default_factory=_uid)
    user_id: str
    name: str
    description: str = ""
    target: int = 1
    color: str = "green"
    icon: str = "target"
    xp_reward: int = 90
    progress: int = 0
    completed: bool = False
    completed_at: Optional[str] = None
    progress_date: str = ""  # YYYY-MM-DD – resets daily
    active: bool = True
    created_at: str = Field(default_factory=_now)


class GoalProgressIn(BaseModel):
    delta: int = Field(default=1, ge=1, le=10000)


# ----------------------- Groups ----------------------- #
class GroupIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    description: Optional[str] = ""
    category: str = "rotina"


class Group(BaseModel):
    id: str = Field(default_factory=_uid)
    name: str
    description: str = ""
    category: str = "rotina"
    owner_id: str
    members: List[str] = Field(default_factory=list)
    created_at: str = Field(default_factory=_now)


class InviteOut(BaseModel):
    id: str
    code: str
    group_id: str
    used: bool = False
    created_at: str


# ----------------------- Chat ----------------------- #
class MessageIn(BaseModel):
    text: Optional[str] = None
    image: Optional[str] = None  # base64 data URL
    proof_goal_id: Optional[str] = None  # if message is a proof for a goal


class Message(BaseModel):
    id: str = Field(default_factory=_uid)
    group_id: str
    user_id: str
    user_name: str
    user_avatar: Optional[str] = None
    text: Optional[str] = None
    image: Optional[str] = None
    proof_goal_id: Optional[str] = None
    proof_goal_name: Optional[str] = None
    is_proof: bool = False
    votes_up: List[str] = Field(default_factory=list)  # user ids
    votes_down: List[str] = Field(default_factory=list)
    approved: Optional[bool] = None  # decided after >=3 votes
    created_at: str = Field(default_factory=_now)


class VoteIn(BaseModel):
    value: int  # 1 or -1
