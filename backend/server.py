from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
import os
import logging
import json
import re
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi.security import OAuth2PasswordBearer
from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
jwt_secret_key = os.environ['JWT_SECRET_KEY']
emergent_llm_key = os.environ['EMERGENT_LLM_KEY']

JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


class ContactDetails(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    designation: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)
    company_name: str = Field(min_length=2, max_length=180)
    website: str = Field(min_length=4, max_length=250)


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: str
    email: str
    contact_completed: bool
    contact_details: Optional[ContactDetails] = None
    created_at: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class MarketDemand(BaseModel):
    overview: str
    demand_score: int = Field(ge=1, le=10)
    key_trends: List[str]


class TopCountry(BaseModel):
    country: str
    reason: str
    opportunity_score: int = Field(ge=1, le=10)


class ComplianceDoc(BaseModel):
    document: str
    description: str
    issuing_authority: str


class PricingRange(BaseModel):
    suggested_min_usd: float
    suggested_max_usd: float
    notes: str


class RiskInsight(BaseModel):
    risk: str
    severity: str
    mitigation: str


class ExportInsights(BaseModel):
    market_demand: MarketDemand
    top_countries: List[TopCountry]
    compliance_docs: List[ComplianceDoc]
    pricing_range: PricingRange
    risks: List[RiskInsight]


class GenerateReportRequest(BaseModel):
    product_name: str = Field(min_length=2, max_length=200)


class ReportResponse(BaseModel):
    id: str
    user_id: str
    product_name: str
    insights: ExportInsights
    created_at: str


class ReportSummary(BaseModel):
    id: str
    product_name: str
    created_at: str


LLM_SYSTEM_PROMPT = """
You are an export intelligence analyst for global trade teams.
Return only valid JSON. No markdown and no extra text.

JSON schema:
{
  "market_demand": {
    "overview": "string",
    "demand_score": 1,
    "key_trends": ["string", "string"]
  },
  "top_countries": [
    {
      "country": "string",
      "reason": "string",
      "opportunity_score": 1
    }
  ],
  "compliance_docs": [
    {
      "document": "string",
      "description": "string",
      "issuing_authority": "string"
    }
  ],
  "pricing_range": {
    "suggested_min_usd": 0,
    "suggested_max_usd": 0,
    "notes": "string"
  },
  "risks": [
    {
      "risk": "string",
      "severity": "Low | Medium | High",
      "mitigation": "string"
    }
  ]
}
""".strip()


def _hash_password(password: str) -> str:
    return pwd_context.hash(password)


def _verify_password(password: str, hashed_password: str) -> bool:
    return pwd_context.verify(password, hashed_password)


def _create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, jwt_secret_key, algorithm=JWT_ALGORITHM)


def _extract_json_from_text(text: str) -> dict:
    match = re.search(r"\{[\s\S]*\}", text)
    if not match:
        raise ValueError("No JSON object found in LLM response")
    return json.loads(match.group(0))


def _serialize_user(user_doc: dict) -> UserResponse:
    return UserResponse(
        id=user_doc["id"],
        email=user_doc["email"],
        contact_completed=user_doc.get("contact_completed", False),
        contact_details=user_doc.get("contact_details"),
        created_at=user_doc["created_at"],
    )


async def _generate_export_insights(product_name: str, user_id: str) -> ExportInsights:
    chat = LlmChat(
        api_key=emergent_llm_key,
        session_id=f"{user_id}-{uuid.uuid4()}",
        system_message=LLM_SYSTEM_PROMPT,
    ).with_model("openai", "gpt-5.2")

    prompt = (
        "Generate export intelligence for this product: "
        f"{product_name}. Keep insights practical for businesses preparing exports. "
        "Return only valid JSON exactly matching the schema."
    )

    response = await chat.send_message(UserMessage(text=prompt))
    raw_text = response if isinstance(response, str) else getattr(response, "text", str(response))
    insights_payload = _extract_json_from_text(raw_text)
    return ExportInsights.model_validate(insights_payload)


async def get_current_user(token: str = Depends(oauth2_scheme)) -> UserResponse:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
    )

    try:
        payload = jwt.decode(token, jwt_secret_key, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise unauthorized
    except JWTError as exc:
        raise unauthorized from exc

    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user_doc:
        raise unauthorized
    return _serialize_user(user_doc)

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}


@api_router.post("/auth/register", response_model=AuthResponse)
async def register_user(payload: UserCreate):
    email = payload.email.strip().lower()
    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    now_iso = datetime.now(timezone.utc).isoformat()
    new_user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "password_hash": _hash_password(payload.password),
        "contact_completed": False,
        "contact_details": None,
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    await db.users.insert_one(new_user.copy())

    token = _create_access_token(new_user["id"], email)
    return AuthResponse(access_token=token, user=_serialize_user(new_user))


@api_router.post("/auth/login", response_model=AuthResponse)
async def login_user(payload: UserLogin):
    email = payload.email.strip().lower()
    user_doc = await db.users.find_one({"email": email}, {"_id": 0})
    if not user_doc or not _verify_password(payload.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    token = _create_access_token(user_doc["id"], email)
    return AuthResponse(access_token=token, user=_serialize_user(user_doc))


@api_router.get("/me", response_model=UserResponse)
async def get_my_profile(current_user: UserResponse = Depends(get_current_user)):
    return current_user


@api_router.put("/me/contact", response_model=UserResponse)
async def save_contact_details(payload: ContactDetails, current_user: UserResponse = Depends(get_current_user)):
    update_fields = {
        "contact_details": payload.model_dump(),
        "contact_completed": True,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.update_one({"id": current_user.id}, {"$set": update_fields})
    updated_user = await db.users.find_one({"id": current_user.id}, {"_id": 0, "password_hash": 0})
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    return _serialize_user(updated_user)


@api_router.post("/reports/generate", response_model=ReportResponse)
async def generate_report(payload: GenerateReportRequest, current_user: UserResponse = Depends(get_current_user)):
    try:
        insights = await _generate_export_insights(payload.product_name.strip(), current_user.id)
    except ValueError as exc:
        logger.warning("Invalid JSON structure returned from GPT-5.2", extra={"user_id": current_user.id})
        raise HTTPException(status_code=502, detail="AI response format error. Please retry") from exc
    except Exception as exc:
        logger.exception("Failed to generate report with GPT-5.2", exc_info=exc)
        raise HTTPException(status_code=502, detail="Unable to generate report right now. Please try again") from exc

    report_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user.id,
        "product_name": payload.product_name.strip(),
        "insights": insights.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.reports.insert_one(report_doc.copy())
    return ReportResponse(**report_doc)


@api_router.get("/reports", response_model=List[ReportSummary])
async def list_reports(current_user: UserResponse = Depends(get_current_user)):
    reports = await db.reports.find(
        {"user_id": current_user.id},
        {"_id": 0, "id": 1, "product_name": 1, "created_at": 1},
    ).sort("created_at", -1).to_list(200)
    return reports


@api_router.get("/reports/{report_id}", response_model=ReportResponse)
async def get_report_by_id(report_id: str, current_user: UserResponse = Depends(get_current_user)):
    report = await db.reports.find_one({"id": report_id, "user_id": current_user.id}, {"_id": 0})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return ReportResponse(**report)

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks

# Include the router in the main app
app.include_router(api_router)


async def _ensure_indexes():
    try:
        await db.users.create_index("email", unique=True)
        await db.reports.create_index([("user_id", 1), ("created_at", -1)])
    except Exception as exc:
        logger.warning("Index creation encountered a transient issue", exc_info=exc)


@app.on_event("startup")
async def startup_indexes():
    asyncio.create_task(_ensure_indexes())

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()