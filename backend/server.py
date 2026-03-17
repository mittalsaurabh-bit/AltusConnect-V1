from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, BackgroundTasks, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
import os
import logging
import json
import re
import hashlib
import random
import math
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi.security import OAuth2PasswordBearer
from emergentintegrations.llm.chat import LlmChat, UserMessage
import resend


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# Configure Resend
resend.api_key = os.environ.get("RESEND_API_KEY")
LEAD_NOTIFICATION_EMAIL = os.environ.get("LEAD_NOTIFICATION_EMAIL", "mittalsaurabh@gmail.com")
# Report generation notification emails - from environment variable
REPORT_NOTIFICATION_EMAILS = os.environ.get("REPORT_NOTIFICATION_EMAILS", "saurabh.mittal@altusexports.com,mittalsaurabh@gmail.com").split(",")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]
jwt_secret_key = os.environ["JWT_SECRET_KEY"]
emergent_llm_key = os.environ["EMERGENT_LLM_KEY"]

JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)

# Create app and router
app = FastAPI()
api_router = APIRouter(prefix="/api")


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


class TrendPoint(BaseModel):
    year: str
    import_value_usd_billion: float


class HSCodeEntry(BaseModel):
    level: str
    code: str
    description: str


class ProductVariant(BaseModel):
    variant: str
    application: str


class ExportStandard(BaseModel):
    market: str
    standard: str
    authority: str


class ProducingCountry(BaseModel):
    country: str
    production_share: float


class GlobalTradeVolume(BaseModel):
    global_export_value_billion: float
    global_import_value_billion: float
    average_price_per_ton: float
    trade_growth_rate: float


class ImportTrendPoint(BaseModel):
    year: str
    import_value_usd_billion: float


class FastestGrowingMarket(BaseModel):
    country: str
    growth_percent: float
    import_value_million: float


class SeasonalDemand(BaseModel):
    month: str
    import_volume_million_tons: float
    demand_intensity: str


class ImportDependency(BaseModel):
    country: str
    dependency_percent: float
    domestic_production: str


class GlobalDemandIntelligence(BaseModel):
    global_import_value_billion: float
    global_import_volume_million_tons: float
    average_import_price_per_ton: float
    importing_countries_count: int
    import_growth_5_year_percent: float
    import_cagr_percent: float
    import_trend_10_years: List[ImportTrendPoint]
    fastest_growing_markets: List[FastestGrowingMarket]
    seasonal_demand: List[SeasonalDemand]
    import_dependency: List[ImportDependency]
    demand_score_global: int
    demand_score_growth: int
    demand_score_dependency: int
    demand_score_stability: int
    overall_demand_score: float


class ExportTrendPoint(BaseModel):
    year: str
    export_value_usd_billion: float


class BuyerSupplierGap(BaseModel):
    country: str
    import_demand_million: float
    domestic_supply: str
    supply_gap: str
    opportunity_score: int


class PriceCompetitiveness(BaseModel):
    country: str
    avg_export_price_per_ton: float
    price_tier: str


class CompetitivePositioning(BaseModel):
    country: str
    export_volume_million: float
    avg_price_per_ton: float
    position: str


class CompetitiveLandscape(BaseModel):
    global_export_value_billion: float
    exporting_countries_count: int
    top_exporter: str
    top_5_exporters_share: float
    export_trend_10_years: List[ExportTrendPoint]
    market_share_distribution: List[dict]
    buyer_supplier_gaps: List[BuyerSupplierGap]
    price_competitiveness: List[PriceCompetitiveness]
    competitive_positioning: List[CompetitivePositioning]
    supply_concentration_top3: float
    supply_concentration_top5: float
    supply_concentration_top10: float
    competition_score_exporters: str
    competition_score_concentration: str
    competition_score_price: str
    overall_competition_score: float
    competition_level: str


class GlobalMarketSize(BaseModel):
    market_value_billion: float
    cagr_percent: float
    forecast_2030_billion: float
    market_trend: List[TrendPoint]


class ProductOverviewData(BaseModel):
    hs_code_primary: str
    hs_code_alternate: List[str]
    hs_code_hierarchy: List[HSCodeEntry]
    product_description: str
    chemical_formula: Optional[str] = None
    physical_form: str
    color: str
    source: str
    variants: List[ProductVariant]
    global_market_size: GlobalMarketSize
    global_trade_volume: GlobalTradeVolume
    top_producing_countries: List[ProducingCountry]
    export_standards: List[ExportStandard]
    export_opportunity_score: int
    demand_level: str
    market_growth: str
    competition_level: str
    entry_barriers: str


class CountryImportStat(BaseModel):
    country: str
    import_value_usd_billion: float
    growth_percent: float
    share_percent: float


class IndustryShare(BaseModel):
    industry: str
    share_percent: float


class ExportCountryStat(BaseModel):
    country: str
    export_value_usd_billion: float
    share_percent: float


class PricingAnalysis(BaseModel):
    min_price_usd_per_ton: float
    max_price_usd_per_ton: float
    avg_price_usd_per_ton: float
    notes: str


class TradeShowEntry(BaseModel):
    trade_show: str
    industry: str
    location: str
    month: str
    organizer: str
    website: str
    importance: str


class MajorApplicationEntry(BaseModel):
    application_end_use_industry: str
    how_the_product_is_used: str
    required_properties: str
    typical_buyer_type: str
    key_markets: str


class ExportOpportunityEntry(BaseModel):
    target_country: str
    opportunity: str
    buyer_segments: str
    import_dependency: str
    typical_order_size: str
    frequency: str
    demand_score: float
    competition_score: float
    logistics_score: float
    overall_score: float
    market_entry_tip: str


class CountryRankEntry(BaseModel):
    rank: int
    country: str
    score: float
    key_industries: str
    why_attractive: str


class CertificationEntry(BaseModel):
    certification: str
    required_in: str
    industry: str
    why_required: str
    how_to_obtain: str


class DetailedExportReport(BaseModel):
    executive_summary: str
    product_overview: str
    product_overview_data: ProductOverviewData
    global_demand_intelligence: GlobalDemandIntelligence
    competitive_landscape: CompetitiveLandscape
    major_applications: List[MajorApplicationEntry]
    global_market_size: str
    import_trends_last_5_years: List[TrendPoint]
    top_importing_countries: List[CountryImportStat]
    buyer_industries: List[IndustryShare]
    top_exporting_countries: List[ExportCountryStat]
    pricing_analysis_estimated_export_prices: PricingAnalysis
    export_opportunities: List[ExportOpportunityEntry]
    country_ranking: List[CountryRankEntry]
    scoring_methodology_explanation: str
    barriers_for_manufacturers: str
    certifications_required: List[CertificationEntry]
    key_trade_shows: List[TradeShowEntry]
    indian_government_and_institutional_support: str
    export_readiness_requirements: str
    role_of_altus_exports: str
    buyer_conversion_strategy: str


class GenerateReportRequest(BaseModel):
    product_name: str = Field(min_length=2, max_length=200)
    hs_code: Optional[str] = Field(default=None, max_length=20)
    product_description: Optional[str] = Field(default=None, max_length=500)


# Product Validation Models
class ProductValidationRequest(BaseModel):
    input_text: str = Field(min_length=2, max_length=200, description="Product name or HS code")


class ProductValidationResponse(BaseModel):
    is_valid: bool
    product_name: str = ""
    hs_code: str = ""
    description: str = ""
    error_message: str = ""


class ReportResponse(BaseModel):
    id: str
    user_id: Optional[str] = None
    product_name: str
    report: DetailedExportReport
    created_at: str
    saved_to_history: bool


class ReportSummary(BaseModel):
    id: str
    product_name: str
    created_at: str


class LeadCaptureRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    designation: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)
    company_name: str = Field(min_length=2, max_length=180)
    website: str = Field(min_length=4, max_length=250)
    message: str = Field(min_length=10, max_length=1200)
    product_name: str = Field(min_length=2, max_length=200)


class LeadCaptureResponse(BaseModel):
    id: str
    status: str
    message: str


# Progressive Report Generation Models
class SectionStatus(BaseModel):
    section_id: str
    section_name: str
    status: str  # pending, generating, completed, failed, retrying
    data: Optional[dict] = None
    error: Optional[str] = None
    retry_count: int = 0


class ReportSessionResponse(BaseModel):
    session_id: str
    product_name: str
    sections: List[SectionStatus]
    created_at: str


class GenerateSectionRequest(BaseModel):
    session_id: str
    section_id: str


class SectionResponse(BaseModel):
    session_id: str
    section_id: str
    section_name: str
    status: str
    data: Optional[dict] = None
    error: Optional[str] = None


# In-memory storage for report sessions (for progressive generation)
# Note: Also persisted to MongoDB for resilience against server restarts
report_sessions = {}
sessions_collection = db["report_sessions"]

# Section definitions for progressive generation
REPORT_SECTIONS = [
    {"id": "product_basics", "name": "Product Overview", "order": 1},
    {"id": "demand_intelligence", "name": "Global Demand Intelligence", "order": 2},
    {"id": "competitive_landscape", "name": "Competitive Landscape", "order": 3},
    {"id": "export_readiness", "name": "Export Readiness", "order": 4},
    {"id": "trade_development", "name": "Trade Development Resources", "order": 5},
    {"id": "export_strategy", "name": "Export Strategy", "order": 6},
    {"id": "buyer_discovery", "name": "Customer List (Buyer Discovery)", "order": 7},
    {"id": "altus_connect_help", "name": "How Altus Connect Can Help", "order": 8},
]


LLM_SYSTEM_PROMPT = """You are a senior global trade analyst specializing in export market intelligence.
Return only valid JSON with double quotes and no markdown.
All data must be realistic and specific to the product being analyzed.
Use actual global trade statistics and market knowledge.""".strip()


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
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.replace("```json", "").replace("```", "").strip()

    match = re.search(r"\{[\s\S]*\}", cleaned)
    candidate = match.group(0) if match else cleaned

    variants = [
        candidate,
        re.sub(r",\s*([}\]])", r"\1", candidate),
        candidate.replace("\u201c", '"').replace("\u201d", '"'),
    ]

    for variant in variants:
        try:
            return json.loads(variant)
        except json.JSONDecodeError:
            continue

    raise ValueError("No valid JSON object found in LLM response")


def _serialize_user(user_doc: dict) -> UserResponse:
    return UserResponse(
        id=user_doc["id"],
        email=user_doc["email"],
        contact_completed=user_doc.get("contact_completed", False),
        contact_details=user_doc.get("contact_details"),
        created_at=user_doc["created_at"],
    )


async def _decode_user_from_token(token: str, raise_on_error: bool = True) -> Optional[UserResponse]:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
    )

    try:
        payload = jwt.decode(token, jwt_secret_key, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            if raise_on_error:
                raise unauthorized
            return None
    except JWTError:
        if raise_on_error:
            raise unauthorized
        return None

    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user_doc:
        if raise_on_error:
            raise unauthorized
        return None
    return _serialize_user(user_doc)


async def _call_llm(session_id: str, prompt: str, max_tokens: int = 2000, timeout: int = 120) -> dict:
    """Make a single focused LLM call with error handling."""
    chat = LlmChat(
        api_key=emergent_llm_key,
        session_id=session_id,
        system_message=LLM_SYSTEM_PROMPT,
    ).with_model("openai", "gpt-5.2").with_params(
        max_tokens=max_tokens,
        timeout=timeout,
    )
    
    response = await chat.send_message(UserMessage(text=prompt))
    
    # Detailed debugging of response
    logger.info(f"LLM Response Debug - Type: {type(response).__name__}")
    if response is not None:
        if hasattr(response, '__dict__'):
            logger.info(f"LLM Response __dict__: {response.__dict__}")
        logger.info(f"LLM Response str repr (first 500 chars): {str(response)[:500]}")
    
    # Try multiple ways to extract the text content
    raw_text = None
    if isinstance(response, str):
        raw_text = response
    elif hasattr(response, 'text'):
        raw_text = response.text
    elif hasattr(response, 'content'):
        raw_text = response.content
    elif hasattr(response, 'message'):
        raw_text = str(response.message)
    else:
        raw_text = str(response) if response else ""
    
    logger.info(f"LLM extracted text length: {len(raw_text) if raw_text else 0}")
    
    if not raw_text or not raw_text.strip():
        logger.warning(f"Empty LLM response for session {session_id}. Response type: {type(response).__name__}")
        raise ValueError("Empty response from LLM")
    
    return _extract_json_from_text(raw_text)


async def _get_product_basics(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call 1: Get comprehensive product overview for export report."""
    hs_context = f"\nKnown HS Code: {known_hs_code}" if known_hs_code else ""
    desc_context = f"\nProduct Description: {known_description}" if known_description else ""
    
    prompt = f"""You are a global trade analyst specializing in export market intelligence.
Generate Section 1: Product Overview of a professional Global Export Opportunity Report.

Product Name: {product_name}
HS Code: {known_hs_code if known_hs_code else "Determine appropriate code"}
{desc_context}

IMPORTANT: Generate comprehensive, realistic data specifically for "{product_name}". 
Focus on global trade relevance, export opportunities, and industry usage.
All information must be accurate and useful for exporters evaluating international markets.

Return JSON with complete, detailed information:
{{
  "hs_code": "{known_hs_code if known_hs_code else f'6-digit HS code for {product_name}'}",
  "hs_chapter": "2-digit chapter code",
  "hs_chapter_desc": "Full chapter description",
  "hs_heading": "4-digit heading code", 
  "hs_heading_desc": "Full heading description",
  "product_summary": "Write 80-120 words explaining: what {product_name} is, key physical/chemical characteristics, major commercial uses, main industries consuming the product. Include HS Code classification and common commercial variants/grades. Make it clear, factual, and useful for exporters.",
  "physical_form": "Primary physical form (e.g., Powder, Liquid, Solid, Granules, Dried whole, etc.)",
  "color": "Typical color/appearance of {product_name}",
  "source": "Source/raw material (e.g., Agricultural - dried rhizomes, Industrial - processed chemicals)",
  "chemical_formula": "Chemical formula if applicable, else null",
  "global_market_value_usd": "Total global market value (e.g., $5.2 billion or $850 million)",
  "global_production_volume": "Global production volume with units (e.g., 1.2 million metric tons, 500,000 MT)",
  "market_cagr_percent": 5.5,
  "commercial_forms": [
    "Commercial form 1 (e.g., Whole dried fingers/rhizomes)",
    "Commercial form 2 (e.g., Ground powder - various mesh sizes)", 
    "Commercial form 3 (e.g., Oleoresin/Extract)",
    "Commercial form 4 (e.g., Curcumin concentrate)",
    "Commercial form 5 (if applicable)"
  ],
  "variants": [
    {{"variant": "Grade/Variant name 1", "description": "Detailed quality characteristics, typical curcumin %, moisture, applications"}},
    {{"variant": "Grade/Variant name 2", "description": "Quality characteristics and typical uses"}},
    {{"variant": "Grade/Variant name 3", "description": "Quality characteristics and typical uses"}},
    {{"variant": "Grade/Variant name 4", "description": "Quality characteristics and typical uses"}}
  ],
  "top_producing_countries": [
    {{"country": "Top producer 1", "production": "Estimated annual production (e.g., 850,000 MT)", "share_percent": 75.0}},
    {{"country": "Producer 2", "production": "Production volume", "share_percent": 10.0}},
    {{"country": "Producer 3", "production": "Production volume", "share_percent": 5.0}},
    {{"country": "Producer 4", "production": "Production volume", "share_percent": 3.0}},
    {{"country": "Producer 5", "production": "Production volume", "share_percent": 2.0}},
    {{"country": "Producer 6", "production": "Production volume", "share_percent": 1.5}},
    {{"country": "Producer 7", "production": "Production volume", "share_percent": 1.0}}
  ],
  "consuming_industries": [
    {{"industry": "Industry 1 (e.g., Food & Beverage)", "usage": "Detailed explanation of how {product_name} is used in this industry"}},
    {{"industry": "Industry 2 (e.g., Pharmaceutical)", "usage": "Detailed usage explanation"}},
    {{"industry": "Industry 3 (e.g., Cosmetics)", "usage": "Detailed usage explanation"}},
    {{"industry": "Industry 4 (e.g., Nutraceuticals)", "usage": "Detailed usage explanation"}},
    {{"industry": "Industry 5 (e.g., Textile/Dyes)", "usage": "Detailed usage explanation"}},
    {{"industry": "Industry 6", "usage": "Detailed usage explanation"}},
    {{"industry": "Industry 7", "usage": "Detailed usage explanation"}}
  ],
  "major_applications": [
    {{"application": "Application 1 (e.g., Spice blends & seasonings)", "industry": "Food Processing", "buyer_type": "Food manufacturers, spice blenders", "key_markets": "USA, EU, Middle East"}},
    {{"application": "Application 2 (e.g., Dietary supplements)", "industry": "Nutraceuticals", "buyer_type": "Supplement manufacturers, pharma companies", "key_markets": "USA, Germany, Japan"}},
    {{"application": "Application 3", "industry": "Industry", "buyer_type": "Typical buyers", "key_markets": "Key destination markets"}},
    {{"application": "Application 4", "industry": "Industry", "buyer_type": "Typical buyers", "key_markets": "Markets"}},
    {{"application": "Application 5", "industry": "Industry", "buyer_type": "Typical buyers", "key_markets": "Markets"}},
    {{"application": "Application 6", "industry": "Industry", "buyer_type": "Typical buyers", "key_markets": "Markets"}},
    {{"application": "Application 7", "industry": "Industry", "buyer_type": "Typical buyers", "key_markets": "Markets"}}
  ],
  "executive_summary": "2-3 sentence professional summary of {product_name}'s global export potential, key opportunities, and market outlook for exporters"
}}

Ensure all data is:
- Structured like a professional consulting market report
- Based on realistic trade and industry knowledge
- Written for exporters evaluating global demand
- Clear, data-oriented, and actionable

Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=3000)


async def _get_trade_data(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call 2: Get trade statistics - importers, exporters, market values."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct: {known_description}" if known_description else ""
    
    prompt = f"""For "{product_name}"{hs_context}, provide realistic global trade statistics.
{desc_context}

IMPORTANT: Generate data specifically for "{product_name}". All countries, values, and industries must be accurate for this specific product trade.

Return JSON with actual major traders of {product_name}:
{{
  "global_market_value_billion": 0.0,
  "market_cagr_percent": 0.0,
  "avg_price_per_ton": 0,
  "min_price_per_ton": 0,
  "max_price_per_ton": 0,
  "top_importing_countries": [
    {{"country": "Country name", "import_value_billion": 0.0, "growth_percent": 0.0}},
    {{"country": "Country name", "import_value_billion": 0.0, "growth_percent": 0.0}},
    {{"country": "Country name", "import_value_billion": 0.0, "growth_percent": 0.0}},
    {{"country": "Country name", "import_value_billion": 0.0, "growth_percent": 0.0}},
    {{"country": "Country name", "import_value_billion": 0.0, "growth_percent": 0.0}}
  ],
  "top_exporting_countries": [
    {{"country": "Country name", "export_value_billion": 0.0, "share_percent": 0.0}},
    {{"country": "Country name", "export_value_billion": 0.0, "share_percent": 0.0}},
    {{"country": "Country name", "export_value_billion": 0.0, "share_percent": 0.0}},
    {{"country": "Country name", "export_value_billion": 0.0, "share_percent": 0.0}},
    {{"country": "Country name", "export_value_billion": 0.0, "share_percent": 0.0}}
  ],
  "buyer_industries": [
    {{"industry": "Industry using {product_name}", "share_percent": 0.0}},
    {{"industry": "Industry using {product_name}", "share_percent": 0.0}},
    {{"industry": "Industry using {product_name}", "share_percent": 0.0}},
    {{"industry": "Industry using {product_name}", "share_percent": 0.0}},
    {{"industry": "Industry using {product_name}", "share_percent": 0.0}}
  ],
  "fastest_growing_markets": [
    {{"country": "Country", "growth_percent": 0.0, "import_value_million": 0.0}},
    {{"country": "Country", "growth_percent": 0.0, "import_value_million": 0.0}},
    {{"country": "Country", "growth_percent": 0.0, "import_value_million": 0.0}}
  ],
  "top_producing_countries": [
    {{"country": "Producer country", "production_share": 0.0}},
    {{"country": "Producer country", "production_share": 0.0}},
    {{"country": "Producer country", "production_share": 0.0}}
  ]
}}
Use realistic trade data for {product_name}. Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=2000)


async def _get_market_analysis(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call 3: Get certifications, trade shows, barriers - simplified prompt."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct: {known_description}" if known_description else ""
    
    prompt = f"""For "{product_name}"{hs_context} exports, provide key market data.
{desc_context}

IMPORTANT: Generate data specifically for "{product_name}". All certifications, trade shows, and barriers must be accurate for this specific product.

Return JSON:
{{
  "certifications": [
    {{"name": "ISO 9001", "markets": "Global", "reason": "Quality management"}},
    {{"name": "FDA", "markets": "USA", "reason": "Import compliance"}},
    {{"name": "CE", "markets": "EU", "reason": "EU market access"}}
  ],
  "trade_shows": [
    {{"name": "Event for {product_name}", "location": "City, Country", "month": "Month"}},
    {{"name": "Second event", "location": "City, Country", "month": "Month"}},
    {{"name": "Third event", "location": "City, Country", "month": "Month"}}
  ],
  "applications": [
    {{"industry": "Main industry for {product_name}", "use": "How used", "buyers": "Buyer types"}},
    {{"industry": "Second industry", "use": "How used", "buyers": "Buyer types"}},
    {{"industry": "Third industry", "use": "How used", "buyers": "Buyer types"}}
  ],
  "barriers": "Export challenges for {product_name}",
  "govt_support": "Indian government support for {product_name} exporters",
  "readiness": "Export requirements for {product_name}"
}}
Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=1500)


async def _get_trade_development_resources(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call: Get Trade Development Resources - trade shows, govt depts, schemes, associations."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct: {known_description}" if known_description else ""
    
    prompt = f"""You are a global trade development and export promotion analyst.
Generate Trade Development Resources for "{product_name}"{hs_context}.
{desc_context}

Provide concise, practical resources that help exporters identify trade platforms, government support, and industry networks.
All data must be specific to "{product_name}" and its industry.

Return JSON:
{{
  "major_trade_shows": [
    {{"name": "Trade show name", "location": "City, Country", "website": "example.com", "month": "Month of event", "relevance": "Why relevant for {product_name}"}},
    {{"name": "Trade show 2", "location": "City, Country", "website": "example.com", "month": "Month", "relevance": "Relevance"}},
    {{"name": "Trade show 3", "location": "City, Country", "website": "example.com", "month": "Month", "relevance": "Relevance"}},
    {{"name": "Trade show 4", "location": "City, Country", "website": "example.com", "month": "Month", "relevance": "Relevance"}},
    {{"name": "Trade show 5", "location": "City, Country", "website": "example.com", "month": "Month", "relevance": "Relevance"}}
  ],
  "government_departments": [
    {{"organization": "Dept name", "country": "Country", "website": "example.gov", "role": "How they support {product_name} exporters"}},
    {{"organization": "Dept 2", "country": "Country", "website": "example.gov", "role": "Support role"}},
    {{"organization": "Dept 3", "country": "Country", "website": "example.gov", "role": "Support role"}},
    {{"organization": "Dept 4", "country": "Country", "website": "example.gov", "role": "Support role"}},
    {{"organization": "Dept 5", "country": "Country", "website": "example.gov", "role": "Support role"}}
  ],
  "export_schemes": [
    {{"scheme": "Scheme name", "country": "Country", "website": "example.gov", "purpose": "How it helps {product_name} exporters"}},
    {{"scheme": "Scheme 2", "country": "Country", "website": "example.gov", "purpose": "Purpose"}},
    {{"scheme": "Scheme 3", "country": "Country", "website": "example.gov", "purpose": "Purpose"}},
    {{"scheme": "Scheme 4", "country": "Country", "website": "example.gov", "purpose": "Purpose"}},
    {{"scheme": "Scheme 5", "country": "Country", "website": "example.gov", "purpose": "Purpose"}}
  ],
  "industry_associations": [
    {{"association": "Association name", "country": "Country", "website": "example.org", "focus": "Industry focus relevant to {product_name}"}},
    {{"association": "Assoc 2", "country": "Country", "website": "example.org", "focus": "Focus"}},
    {{"association": "Assoc 3", "country": "Country", "website": "example.org", "focus": "Focus"}},
    {{"association": "Assoc 4", "country": "Country", "website": "example.org", "focus": "Focus"}},
    {{"association": "Assoc 5", "country": "Country", "website": "example.org", "focus": "Focus"}}
  ]
}}
Include India-specific schemes and export promotion councils.
Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=2500)


async def _get_global_demand_intelligence(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call: Get Global Demand Intelligence - consumer countries, market trends, import data."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct: {known_description}" if known_description else ""
    
    prompt = f"""You are a global trade intelligence analyst. Do a deep research.
Generate Section 2: Global Demand Intelligence for "{product_name}"{hs_context}.
{desc_context}

Provide concise, data-oriented insights useful for exporters evaluating international demand.
All data must be specific to "{product_name}" and realistic based on global trade patterns.

Return JSON:
{{
  "top_consumer_countries": [
    {{"rank": 1, "country": "Country name", "market_size": "Market size (e.g., $2.5 billion)", "notes": "Key consumption drivers and market characteristics"}},
    {{"rank": 2, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 3, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 4, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 5, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 6, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 7, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 8, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 9, "country": "Country", "market_size": "Size", "notes": "Notes"}},
    {{"rank": 10, "country": "Country", "market_size": "Size", "notes": "Notes"}}
  ],
  "key_market_trends": [
    "Trend 1: Detailed explanation of a key factor driving global demand for {product_name}",
    "Trend 2: Another important market trend",
    "Trend 3: Regulatory or sustainability trend",
    "Trend 4: Technological or innovation trend",
    "Trend 5: Product substitution or innovation trend",
    "Trend 6: Consumer preference shift",
    "Trend 7: Supply chain or sourcing trend"
  ],
  "top_importing_countries": [
    {{"country": "Country 1", "import_volume": "Volume (e.g., 150,000 MT)", "import_value": "Value (e.g., $450 million)"}},
    {{"country": "Country 2", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 3", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 4", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 5", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 6", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 7", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 8", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 9", "import_volume": "Volume", "import_value": "Value"}},
    {{"country": "Country 10", "import_volume": "Volume", "import_value": "Value"}}
  ],
  "import_trends_analysis": "3-4 sentences analyzing historical import trend, estimated demand growth rate, and major shifts in sourcing countries over the last 10 years",
  "fastest_growing_markets": [
    {{"country": "Country 1", "growth_rate": "Growth % (e.g., 25% CAGR)", "reason": "Reason for rapid growth"}},
    {{"country": "Country 2", "growth_rate": "Growth %", "reason": "Reason"}},
    {{"country": "Country 3", "growth_rate": "Growth %", "reason": "Reason"}},
    {{"country": "Country 4", "growth_rate": "Growth %", "reason": "Reason"}},
    {{"country": "Country 5", "growth_rate": "Growth %", "reason": "Reason"}},
    {{"country": "Country 6", "growth_rate": "Growth %", "reason": "Reason"}}
  ],
  "import_dependent_countries": [
    {{"country": "Country 1", "import_dependency": "Dependency % (e.g., 95%)", "opportunity_level": "High/Medium/Low"}},
    {{"country": "Country 2", "import_dependency": "Dependency %", "opportunity_level": "Level"}},
    {{"country": "Country 3", "import_dependency": "Dependency %", "opportunity_level": "Level"}},
    {{"country": "Country 4", "import_dependency": "Dependency %", "opportunity_level": "Level"}},
    {{"country": "Country 5", "import_dependency": "Dependency %", "opportunity_level": "Level"}},
    {{"country": "Country 6", "import_dependency": "Dependency %", "opportunity_level": "Level"}}
  ]
}}
Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=3000)


async def _get_competitive_landscape(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call: Get Competitive Landscape - production overview, top producers, exporters."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct: {known_description}" if known_description else ""
    
    prompt = f"""You are a global trade intelligence analyst. Do a deep research.
Generate Section 3: Competitive Landscape for "{product_name}"{hs_context}.
{desc_context}

Provide concise, data-driven insights useful for exporters evaluating global competition.
All data must be specific to "{product_name}" and realistic based on global production patterns.

Return JSON:
{{
  "global_production_overview": "80-120 words covering: major producing regions, production concentration, global supply chain structure. Focus on insights relevant to exporters assessing competition for {product_name}.",
  "top_producing_countries": [
    {{"country": "Country 1", "production_volume": "Production volume (e.g., 850,000 MT)", "global_share_percent": 75.0}},
    {{"country": "Country 2", "production_volume": "Volume", "global_share_percent": 10.0}},
    {{"country": "Country 3", "production_volume": "Volume", "global_share_percent": 5.0}},
    {{"country": "Country 4", "production_volume": "Volume", "global_share_percent": 3.0}},
    {{"country": "Country 5", "production_volume": "Volume", "global_share_percent": 2.0}},
    {{"country": "Country 6", "production_volume": "Volume", "global_share_percent": 1.5}},
    {{"country": "Country 7", "production_volume": "Volume", "global_share_percent": 1.0}},
    {{"country": "Country 8", "production_volume": "Volume", "global_share_percent": 0.8}},
    {{"country": "Country 9", "production_volume": "Volume", "global_share_percent": 0.5}},
    {{"country": "Country 10", "production_volume": "Volume", "global_share_percent": 0.3}}
  ],
  "top_exporting_countries": [
    {{"country": "Country 1", "export_volume": "Export volume (e.g., 320,000 MT)", "export_value": "Export value (e.g., $780 million)"}},
    {{"country": "Country 2", "export_volume": "Volume", "export_value": "Value"}},
    {{"country": "Country 3", "export_volume": "Volume", "export_value": "Value"}},
    {{"country": "Country 4", "export_volume": "Volume", "export_value": "Value"}},
    {{"country": "Country 5", "export_volume": "Volume", "export_value": "Value"}},
    {{"country": "Country 6", "export_volume": "Volume", "export_value": "Value"}},
    {{"country": "Country 7", "export_volume": "Volume", "export_value": "Value"}}
  ]
}}
Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=2500)


async def _get_buyer_discovery(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call: Get Buyer Discovery - target industries, importing countries, potential buyers, distributors."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct: {known_description}" if known_description else ""
    
    prompt = f"""You are a global trade intelligence analyst specializing in buyer discovery for exporters. Do a deep research.
Generate a Buyer Discovery section for "{product_name}"{hs_context}.
{desc_context}

IMPORTANT RULES:
- All companies MUST be from countries OTHER THAN India. Do NOT include any Indian companies.
- All data must be realistic and specific to "{product_name}".
- Include companies from USA, Europe, Middle East, Asia (excluding India), Africa, etc.

Return JSON:
{{
  "target_industries": [
    {{"industry": "Industry 1 (e.g., Food & Beverage Processing)", "product_use": "How {product_name} is used in this industry"}},
    {{"industry": "Industry 2", "product_use": "Product usage"}},
    {{"industry": "Industry 3", "product_use": "Product usage"}},
    {{"industry": "Industry 4", "product_use": "Product usage"}},
    {{"industry": "Industry 5", "product_use": "Product usage"}},
    {{"industry": "Industry 6", "product_use": "Product usage"}},
    {{"industry": "Industry 7", "product_use": "Product usage"}}
  ],
  "top_importing_countries": [
    {{"country": "Country 1 (NOT India)", "import_volume": "Import volume (e.g., 150,000 MT)", "key_industry": "Main consuming industry"}},
    {{"country": "Country 2", "import_volume": "Volume", "key_industry": "Industry"}},
    {{"country": "Country 3", "import_volume": "Volume", "key_industry": "Industry"}},
    {{"country": "Country 4", "import_volume": "Volume", "key_industry": "Industry"}},
    {{"country": "Country 5", "import_volume": "Volume", "key_industry": "Industry"}},
    {{"country": "Country 6", "import_volume": "Volume", "key_industry": "Industry"}},
    {{"country": "Country 7", "import_volume": "Volume", "key_industry": "Industry"}}
  ],
  "sample_buyers": [
    {{"company": "Company Name 1 (NOT from India)", "country": "Country (NOT India)", "industry": "Industry sector", "website": "company.com", "contact_person": "Procurement Manager", "designation": "Procurement Manager"}},
    {{"company": "Company 2", "country": "USA/Europe/Middle East/etc", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 3", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 4", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 5", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 6", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 7", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 8", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 9", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}},
    {{"company": "Company 10", "country": "Country", "industry": "Industry", "website": "website.com", "contact_person": "Name", "designation": "Title"}}
  ],
  "distributors_importers": [
    {{"company": "Distributor 1 (NOT from India)", "country": "Country (NOT India)", "website": "distributor.com", "description": "Specializes in {product_name} distribution"}},
    {{"company": "Distributor 2", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 3", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 4", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 5", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 6", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 7", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 8", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 9", "country": "Country", "website": "website.com", "description": "Description"}},
    {{"company": "Distributor 10", "country": "Country", "website": "website.com", "description": "Description"}}
  ],
  "trade_data_intelligence": [
    {{"company": "Importer 1 (NOT from India)", "country": "Country (NOT India)", "website": "importer.com", "import_volume": "Est. annual import volume", "notes": "Key supplier relationships", "contact_person": "Buyer Name"}},
    {{"company": "Importer 2", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 3", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 4", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 5", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 6", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 7", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 8", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 9", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}},
    {{"company": "Importer 10", "country": "Country", "website": "website.com", "import_volume": "Volume", "notes": "Notes", "contact_person": "Name"}}
  ]
}}

REMINDER: NO INDIAN COMPANIES. All companies must be from international markets (USA, EU, UK, UAE, Japan, China, etc.)
Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=4000)


async def _get_export_readiness(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call: Get Export Readiness - comprehensive export readiness report."""
    hs_code_str = known_hs_code if known_hs_code else "N/A"
    
    prompt = f"""Generate Export Readiness Report for {product_name} (HS Code: {hs_code_str}).

Return JSON with 5 arrays as shown below. Fill each with relevant items for {product_name}:

{{
  "certifications_required": [
    {{"certification": "ISO 22000", "applicable_market": "Global", "purpose": "Food safety management system", "how_to_obtain": "Third-party certification body audit"}},
    {{"certification": "HACCP", "applicable_market": "Global", "purpose": "Hazard analysis critical control points", "how_to_obtain": "Accredited certification body"}},
    {{"certification": "More certifications relevant to {product_name}...", "applicable_market": "...", "purpose": "...", "how_to_obtain": "..."}}
  ],
  "compliance_requirements": [
    {{"market": "United States", "regulation": "FDA FSMA", "description": "Food safety requirements for {product_name}"}},
    {{"market": "European Union", "regulation": "EU regulation", "description": "Description for {product_name}"}},
    {{"market": "UK", "regulation": "...", "description": "..."}},
    {{"market": "UAE", "regulation": "...", "description": "..."}},
    {{"market": "Japan", "regulation": "...", "description": "..."}},
    {{"market": "Australia", "regulation": "...", "description": "..."}}
  ],
  "export_documentation": [
    {{"document": "Commercial Invoice", "purpose": "Trade document detailing goods and prices"}},
    {{"document": "Certificate of Origin", "purpose": "Proof of country of manufacture"}},
    {{"document": "More documents for {product_name}...", "purpose": "..."}}
  ],
  "testing_quality_standards": [
    {{"test": "Purity Testing", "region": "Global", "purpose": "Verify product quality"}},
    {{"test": "Heavy Metal Testing", "region": "EU, USA", "purpose": "Check contamination levels"}},
    {{"test": "More tests for {product_name}...", "region": "...", "purpose": "..."}}
  ],
  "export_readiness_checklist": [
    {{"item": "Obtain IEC Code", "category": "Legal & Compliance", "details": "Register with DGFT"}},
    {{"item": "Product certifications", "category": "Legal & Compliance", "details": "ISO, HACCP as required"}},
    {{"item": "Quality testing completed", "category": "Product & Quality", "details": "Lab tests for {product_name}"}},
    {{"item": "Export packaging ready", "category": "Packaging & Labeling", "details": "Export-grade packaging"}},
    {{"item": "Documentation prepared", "category": "Logistics & Documentation", "details": "Invoice, packing list, COO"}},
    {{"item": "Buyer requirements verified", "category": "Market Preparation", "details": "Importer specifications"}}
  ]
}}

Include 6-8 certifications, 6 compliance requirements, 7-8 documents, 5-6 tests, and 10 checklist items.
All information must be specific to {product_name}. Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=3000, timeout=90)


async def _generate_detailed_report(product_name: str, session_owner: str) -> DetailedExportReport:
    """Generate report using multiple focused LLM calls for reliability."""
    seed = int(hashlib.sha256(product_name.lower().encode()).hexdigest()[:8], 16)
    rng = random.Random(seed)
    
    base_session_id = f"{session_owner}-{uuid.uuid4()}"
    
    # Initialize data containers
    product_basics = {}
    trade_data = {}
    market_analysis = {}
    
    # Make 3 separate LLM calls - each focused and smaller
    # This is more reliable than one massive call
    
    # Call 1: Product basics
    try:
        logger.info(f"LLM Call 1: Getting product basics for {product_name}")
        product_basics = await _get_product_basics(product_name, f"{base_session_id}-basics")
        logger.info(f"LLM Call 1 SUCCESS: Got product basics")
    except Exception as e:
        logger.warning(f"LLM Call 1 FAILED: {str(e)[:200]}")
        product_basics = {}
    
    # Call 2: Trade data
    try:
        logger.info(f"LLM Call 2: Getting trade data for {product_name}")
        trade_data = await _get_trade_data(product_name, f"{base_session_id}-trade")
        logger.info(f"LLM Call 2 SUCCESS: Got trade data")
    except Exception as e:
        logger.warning(f"LLM Call 2 FAILED: {str(e)[:200]}")
        trade_data = {}
    
    # Call 3: Market analysis
    try:
        logger.info(f"LLM Call 3: Getting market analysis for {product_name}")
        market_analysis = await _get_market_analysis(product_name, f"{base_session_id}-analysis")
        logger.info(f"LLM Call 3 SUCCESS: Got market analysis")
    except Exception as e:
        logger.warning(f"LLM Call 3 FAILED: {str(e)[:200]}")
        market_analysis = {}
    
    # Check if we got enough data - at least trade data should be present
    if not trade_data.get("top_importing_countries") and not trade_data.get("top_exporting_countries"):
        logger.error(f"Insufficient LLM data for {product_name} - trade data missing")
        raise ValueError("Unable to generate product-specific data. Please try again.")
    
    # Extract and process LLM data
    hs_code = str(product_basics.get("hs_code", "000000"))
    hs_chapter = str(product_basics.get("hs_chapter", hs_code[:2]))
    hs_heading = str(product_basics.get("hs_heading", hs_code[:4]))
    
    # Process importing countries
    llm_importers = trade_data.get("top_importing_countries", [])
    if isinstance(llm_importers, list) and len(llm_importers) >= 3:
        raw_import_values = [float(c.get("import_value_billion", rng.uniform(1, 5))) for c in llm_importers[:5]]
        total_import = sum(raw_import_values)
        top_importing = []
        for i, c in enumerate(llm_importers[:5]):
            value = raw_import_values[i]
            share = round((value / total_import) * 100, 1) if total_import > 0 else 20.0
            top_importing.append({
                "country": c.get("country", f"Country {i+1}"),
                "import_value_usd_billion": round(value, 2),
                "growth_percent": round(float(c.get("growth_percent", rng.uniform(3, 12))), 1),
                "share_percent": share,
            })
        top_importing.sort(key=lambda x: x["import_value_usd_billion"], reverse=True)
    else:
        raise ValueError("Unable to get importing countries data. Please try again.")
    
    total_import = sum(c["import_value_usd_billion"] for c in top_importing)
    
    # Process exporting countries
    llm_exporters = trade_data.get("top_exporting_countries", [])
    if isinstance(llm_exporters, list) and len(llm_exporters) >= 3:
        raw_export_values = [float(c.get("export_value_billion", rng.uniform(1, 5))) for c in llm_exporters[:5]]
        total_export = sum(raw_export_values)
        top_exporting = []
        for i, c in enumerate(llm_exporters[:5]):
            value = raw_export_values[i]
            share = round((value / total_export) * 100, 1) if total_export > 0 else 20.0
            top_exporting.append({
                "country": c.get("country", f"Country {i+1}"),
                "export_value_usd_billion": round(value, 2),
                "share_percent": share,
            })
        top_exporting.sort(key=lambda x: x["export_value_usd_billion"], reverse=True)
    else:
        raise ValueError("Unable to get exporting countries data. Please try again.")
    
    total_export = sum(c["export_value_usd_billion"] for c in top_exporting)
    
    # Process buyer industries
    llm_industries = trade_data.get("buyer_industries", [])
    if isinstance(llm_industries, list) and len(llm_industries) >= 3:
        raw_shares = [float(c.get("share_percent", rng.uniform(10, 30))) for c in llm_industries[:5]]
        share_total = sum(raw_shares)
        buyer_industries = [
            {"industry": c.get("industry", f"Industry {i+1}"), "share_percent": round((raw_shares[i] / share_total) * 100, 1) if share_total > 0 else 20.0}
            for i, c in enumerate(llm_industries[:5])
        ]
    else:
        buyer_industries = [
            {"industry": f"{product_name} Processing", "share_percent": 35.0},
            {"industry": "Manufacturing", "share_percent": 25.0},
            {"industry": "Retail & Distribution", "share_percent": 20.0},
            {"industry": "Industrial Applications", "share_percent": 12.0},
            {"industry": "Other Sectors", "share_percent": 8.0},
        ]
    
    # Price data
    avg_price = float(trade_data.get("avg_price_per_ton", rng.uniform(1000, 3000)))
    min_price = float(trade_data.get("min_price_per_ton", avg_price * 0.7))
    max_price = float(trade_data.get("max_price_per_ton", avg_price * 1.4))
    
    # Market data
    global_market_value = float(trade_data.get("global_market_value_billion", total_import * 2.2))
    market_cagr = float(trade_data.get("market_cagr_percent", rng.uniform(4, 8)))
    
    # Generate import trends
    years = ["2020", "2021", "2022", "2023", "2024"]
    base_import = total_import * 0.75
    import_trends = []
    for index, year in enumerate(years):
        growth_factor = 1 + (market_cagr / 100 * index)
        import_trends.append({
            "year": year,
            "import_value_usd_billion": round(base_import * growth_factor, 2),
        })
    
    # Process product variants
    llm_variants = product_basics.get("variants", [])
    if isinstance(llm_variants, list) and len(llm_variants) >= 2:
        variants = [
            {"variant": v.get("variant", f"{product_name} Grade {i+1}"), "application": v.get("application", "General use")}
            for i, v in enumerate(llm_variants[:4])
        ]
    else:
        variants = [
            {"variant": f"Standard {product_name}", "application": "General industrial use"},
            {"variant": f"Premium {product_name}", "application": "Food and retail markets"},
            {"variant": f"Export Grade {product_name}", "application": "International trade compliance"},
        ]
    
    # Build Product Overview Data
    product_overview_data = {
        "hs_code_primary": hs_code,
        "hs_code_alternate": [hs_heading + str(rng.randint(10, 99)) for _ in range(2)],
        "hs_code_hierarchy": [
            {"level": "Chapter", "code": hs_chapter, "description": product_basics.get("hs_chapter_desc", f"{product_name} Related Products")},
            {"level": "Heading", "code": hs_heading, "description": product_basics.get("hs_heading_desc", f"{product_name} and Derivatives")},
            {"level": "Subheading", "code": hs_code, "description": product_name},
        ],
        "product_description": product_basics.get("product_description", f"{product_name} is a globally traded commodity with diverse applications across multiple industries. Available in various grades and forms to meet international quality standards and buyer specifications."),
        "chemical_formula": product_basics.get("chemical_formula"),
        "physical_form": product_basics.get("physical_form", rng.choice(["Powder", "Granules", "Liquid", "Solid"])),
        "color": product_basics.get("color", rng.choice(["White", "Brown", "Natural", "Golden"])),
        "source": product_basics.get("source", rng.choice(["Agricultural", "Industrial", "Natural"])),
        "variants": variants,
        "global_market_size": {
            "market_value_billion": round(global_market_value, 1),
            "cagr_percent": round(market_cagr, 1),
            "forecast_2030_billion": round(global_market_value * (1 + market_cagr/100) ** 5, 1),
            "market_trend": import_trends,
        },
        "global_trade_volume": {
            "global_export_value_billion": round(total_export, 2),
            "global_import_value_billion": round(total_import, 2),
            "average_price_per_ton": round(avg_price, 0),
            "trade_growth_rate": round(market_cagr, 1),
        },
        "top_producing_countries": _process_producing_countries(trade_data.get("top_producing_countries", []), top_exporting, rng),
        "export_standards": [
            {"market": "USA", "standard": "FDA Compliance", "authority": "US FDA"},
            {"market": "EU", "standard": "REACH / CE", "authority": "European Commission"},
            {"market": "Global", "standard": "ISO 9001", "authority": "ISO"},
            {"market": "Food Grade", "standard": "HACCP / FSSAI", "authority": "Food Safety Authority"},
            {"market": "Quality", "standard": "GMP", "authority": "Industry Standard"},
        ],
        "export_opportunity_score": rng.randint(6, 9),
        "demand_level": rng.choice(["High", "Medium-High", "Growing"]),
        "market_growth": rng.choice(["Stable", "Growing", "Accelerating"]),
        "competition_level": rng.choice(["Medium", "Medium-High", "Moderate"]),
        "entry_barriers": rng.choice(["Low", "Low-Medium", "Moderate"]),
    }
    
    # Build Global Demand Intelligence
    global_demand_intelligence = _build_global_demand_intelligence(
        product_name, total_import, avg_price, market_cagr, trade_data, rng
    )
    
    # Build Competitive Landscape
    competitive_landscape = _build_competitive_landscape(
        product_name, total_export, avg_price, top_exporting, rng
    )
    
    # Build Major Applications
    major_applications = _build_major_applications(product_name, market_analysis, rng)
    
    # Process certifications
    certifications_list = _process_certifications(product_name, market_analysis)
    
    # Process trade shows
    key_trade_shows = _process_trade_shows(product_name, market_analysis)
    
    # Build export opportunities
    export_opportunities, country_ranking = _build_export_opportunities(product_name, top_importing, rng)
    
    # Build final report
    report_payload = {
        "executive_summary": product_basics.get("executive_summary", f"{product_name} presents significant global export potential with strong demand across developed and emerging markets. Strategic market entry focusing on quality compliance and buyer relationships can drive sustainable export growth."),
        "product_overview": product_basics.get("product_description", f"{product_name} is a globally traded product with diverse applications. Key quality parameters include purity, consistency, packaging standards, and compliance documentation."),
        "product_overview_data": product_overview_data,
        "global_demand_intelligence": global_demand_intelligence,
        "competitive_landscape": competitive_landscape,
        "major_applications": major_applications,
        "global_market_size": f"The global {product_name} market is valued at ${global_market_value:.1f} billion with a CAGR of {market_cagr:.1f}%. Trade flows indicate steady growth with opportunities for quality-focused exporters.",
        "import_trends_last_5_years": import_trends,
        "top_importing_countries": top_importing,
        "buyer_industries": buyer_industries,
        "top_exporting_countries": top_exporting,
        "pricing_analysis_estimated_export_prices": {
            "min_price_usd_per_ton": round(min_price, 0),
            "max_price_usd_per_ton": round(max_price, 0),
            "avg_price_usd_per_ton": round(avg_price, 0),
            "notes": market_analysis.get("pricing_notes", f"{product_name} pricing varies by grade, quality specifications, order volume, and destination market."),
        },
        "key_trade_shows": key_trade_shows,
        "export_opportunities": export_opportunities,
        "country_ranking": country_ranking,
        "scoring_methodology_explanation": "Demand Score (50%): Based on import size, market growth, and industry usage. Competition Score (30%): Based on supplier concentration and market saturation. Logistics Score (20%): Based on shipping cost, distance, and trade agreements.",
        "barriers_for_manufacturers": market_analysis.get("barriers", market_analysis.get("barriers_for_manufacturers", f"{product_name} manufacturers face challenges including quality consistency, meeting international standards, export documentation, and discovering qualified buyers.")),
        "certifications_required": certifications_list,
        "indian_government_and_institutional_support": market_analysis.get("govt_support", market_analysis.get("indian_government_support", f"Indian {product_name} exporters can leverage Export Promotion Councils, MEIS/RoDTEP schemes, ECGC insurance, and support from FIEO and industry associations.")),
        "export_readiness_requirements": market_analysis.get("readiness", market_analysis.get("export_readiness_requirements", f"To export {product_name} successfully: consistent production capacity, quality documentation, compliant packaging, clear pricing strategy, and logistics partnerships.")),
        "role_of_altus_exports": f"Altus Connect helps {product_name} exporters with market intelligence, buyer discovery, compliance planning, documentation support, and conversion strategy to accelerate global market entry.",
        "buyer_conversion_strategy": f"For {product_name}: use segmented buyer outreach by industry vertical, share quality certifications, offer pilot shipment terms, and maintain structured follow-up to convert leads.",
    }
    
    return DetailedExportReport.model_validate(report_payload)


def _process_producing_countries(llm_data: list, top_exporting: list, rng) -> list:
    """Process top producing countries from LLM data."""
    if isinstance(llm_data, list) and len(llm_data) >= 2:
        return [
            {"country": c.get("country", "Unknown"), "production_share": round(float(c.get("production_share", 20)), 1)}
            for c in llm_data[:5]
        ]
    return [
        {"country": c["country"], "production_share": round(c["share_percent"] * rng.uniform(0.9, 1.1), 1)}
        for c in top_exporting[:5]
    ]


def _build_global_demand_intelligence(product_name: str, total_import: float, avg_price: float, market_cagr: float, trade_data: dict, rng) -> dict:
    """Build the Global Demand Intelligence section."""
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    base_monthly_volume = total_import * 1000 / 12
    
    seasonal_demand = []
    for i, month in enumerate(months):
        seasonal_factor = 1.0 + 0.3 * math.sin((i - 2) * math.pi / 6)
        volume = round(base_monthly_volume * seasonal_factor * rng.uniform(0.9, 1.1), 1)
        
        if seasonal_factor > 1.2:
            intensity = "Peak"
        elif seasonal_factor > 1.0:
            intensity = "High"
        elif seasonal_factor > 0.85:
            intensity = "Medium"
        else:
            intensity = "Low"
        
        seasonal_demand.append({
            "month": month,
            "import_volume_million_tons": volume,
            "demand_intensity": intensity,
        })
    
    # 10-year import trend
    base_value = total_import * 0.55
    import_trend_10_years = []
    for year_offset in range(10):
        year = 2015 + year_offset
        growth_factor = 1 + (year_offset * 0.065)
        value = round(base_value * growth_factor * rng.uniform(0.95, 1.05), 2)
        import_trend_10_years.append({
            "year": str(year),
            "import_value_usd_billion": value,
        })
    
    # Fastest growing markets from LLM or generate
    llm_fastest = trade_data.get("fastest_growing_markets", [])
    if isinstance(llm_fastest, list) and len(llm_fastest) >= 2:
        fastest_growing_markets = [
            {"country": m.get("country", "Unknown"), "growth_percent": round(float(m.get("growth_percent", 25)), 0), "import_value_million": round(float(m.get("import_value_million", 300)), 0)}
            for m in llm_fastest[:5]
        ]
    else:
        fastest_growing_markets = [
            {"country": "Vietnam", "growth_percent": round(rng.uniform(35, 50), 0), "import_value_million": round(rng.uniform(250, 450), 0)},
            {"country": "Mexico", "growth_percent": round(rng.uniform(30, 45), 0), "import_value_million": round(rng.uniform(350, 550), 0)},
            {"country": "Poland", "growth_percent": round(rng.uniform(28, 40), 0), "import_value_million": round(rng.uniform(220, 380), 0)},
        ]
    fastest_growing_markets.sort(key=lambda x: x["growth_percent"], reverse=True)
    
    # Import dependency
    import_dependency = [
        {"country": "UAE", "dependency_percent": rng.randint(95, 100), "domestic_production": "None"},
        {"country": "Singapore", "dependency_percent": rng.randint(90, 98), "domestic_production": "None"},
        {"country": "Germany", "dependency_percent": rng.randint(70, 88), "domestic_production": "Low"},
        {"country": "Japan", "dependency_percent": rng.randint(60, 75), "domestic_production": "Low"},
        {"country": "USA", "dependency_percent": rng.randint(35, 55), "domestic_production": "Medium"},
        {"country": "China", "dependency_percent": rng.randint(10, 25), "domestic_production": "High"},
    ]
    import_dependency.sort(key=lambda x: x["dependency_percent"], reverse=True)
    
    # Demand scores
    demand_score_global = rng.randint(3, 4)
    demand_score_growth = rng.randint(2, 4)
    demand_score_dependency = rng.randint(3, 4)
    demand_score_stability = rng.randint(2, 4)
    overall_demand_score = round((demand_score_global + demand_score_growth + demand_score_dependency + demand_score_stability) / 4 * 2.5, 1)
    
    return {
        "global_import_value_billion": round(total_import, 2),
        "global_import_volume_million_tons": round(total_import * rng.uniform(3.5, 5.5), 1),
        "average_import_price_per_ton": round(avg_price, 0),
        "importing_countries_count": rng.randint(145, 185),
        "import_growth_5_year_percent": round(rng.uniform(18, 32), 0),
        "import_cagr_percent": round(market_cagr, 1),
        "import_trend_10_years": import_trend_10_years,
        "fastest_growing_markets": fastest_growing_markets,
        "seasonal_demand": seasonal_demand,
        "import_dependency": import_dependency,
        "demand_score_global": demand_score_global,
        "demand_score_growth": demand_score_growth,
        "demand_score_dependency": demand_score_dependency,
        "demand_score_stability": demand_score_stability,
        "overall_demand_score": overall_demand_score,
    }


def _build_competitive_landscape(product_name: str, total_export: float, avg_price: float, top_exporting: list, rng) -> dict:
    """Build the Competitive Landscape section."""
    # 10-year export trend
    export_base_value = total_export * 0.5
    export_trend_10_years = []
    for year_offset in range(10):
        year = 2015 + year_offset
        growth_factor = 1 + (year_offset * 0.058)
        value = round(export_base_value * growth_factor * rng.uniform(0.92, 1.08), 2)
        export_trend_10_years.append({
            "year": str(year),
            "export_value_usd_billion": value,
        })
    
    # Market share distribution
    top_exporter = top_exporting[0] if top_exporting else {"country": "Unknown", "share_percent": 25}
    market_share_distribution = [
        {"segment": top_exporting[i]["country"] if i < len(top_exporting) else "Other", 
         "share": top_exporting[i]["share_percent"] if i < len(top_exporting) else 100 - sum(e["share_percent"] for e in top_exporting[:4])}
        for i in range(5)
    ]
    others_share = max(0, 100 - sum(m["share"] for m in market_share_distribution[:4]))
    market_share_distribution[4] = {"segment": "Others", "share": round(others_share, 1)}
    
    # Buyer-Supplier Gap Analysis
    buyer_supplier_gaps = [
        {"country": "UAE", "import_demand_million": round(rng.uniform(350, 500), 0), "domestic_supply": "None", "supply_gap": "High Opportunity", "opportunity_score": 9},
        {"country": "Singapore", "import_demand_million": round(rng.uniform(280, 420), 0), "domestic_supply": "None", "supply_gap": "High Opportunity", "opportunity_score": 9},
        {"country": "Vietnam", "import_demand_million": round(rng.uniform(250, 380), 0), "domestic_supply": "Low", "supply_gap": "High Opportunity", "opportunity_score": 8},
        {"country": "Mexico", "import_demand_million": round(rng.uniform(350, 480), 0), "domestic_supply": "Moderate", "supply_gap": "Medium Opportunity", "opportunity_score": 7},
        {"country": "Germany", "import_demand_million": round(rng.uniform(800, 1100), 0), "domestic_supply": "High", "supply_gap": "Low Opportunity", "opportunity_score": 5},
        {"country": "China", "import_demand_million": round(rng.uniform(700, 950), 0), "domestic_supply": "High", "supply_gap": "Saturated", "opportunity_score": 3},
    ]
    
    # Price competitiveness
    price_base = avg_price
    price_competitiveness = [
        {"country": "Germany", "avg_export_price_per_ton": round(price_base * 1.35, 0), "price_tier": "Premium"},
        {"country": "Japan", "avg_export_price_per_ton": round(price_base * 1.25, 0), "price_tier": "Premium"},
        {"country": "USA", "avg_export_price_per_ton": round(price_base * 1.15, 0), "price_tier": "Competitive"},
        {"country": "Brazil", "avg_export_price_per_ton": round(price_base * 0.95, 0), "price_tier": "Competitive"},
        {"country": "China", "avg_export_price_per_ton": round(price_base * 0.78, 0), "price_tier": "Budget"},
        {"country": "India", "avg_export_price_per_ton": round(price_base * 0.72, 0), "price_tier": "Budget"},
    ]
    price_competitiveness.sort(key=lambda x: x["avg_export_price_per_ton"], reverse=True)
    
    # Competitive positioning
    competitive_positioning = [
        {"country": "China", "export_volume_million": round(total_export * 0.32 * 1000, 0), "avg_price_per_ton": round(price_base * 0.78, 0), "position": "Low Cost Leader"},
        {"country": "India", "export_volume_million": round(total_export * 0.18 * 1000, 0), "avg_price_per_ton": round(price_base * 0.72, 0), "position": "Low Cost Leader"},
        {"country": "Germany", "export_volume_million": round(total_export * 0.15 * 1000, 0), "avg_price_per_ton": round(price_base * 1.35, 0), "position": "Premium Supplier"},
        {"country": "USA", "export_volume_million": round(total_export * 0.12 * 1000, 0), "avg_price_per_ton": round(price_base * 1.15, 0), "position": "Volume Player"},
        {"country": "Japan", "export_volume_million": round(total_export * 0.08 * 1000, 0), "avg_price_per_ton": round(price_base * 1.25, 0), "position": "Niche Player"},
    ]
    
    # Supply concentration
    supply_concentration_top3 = round(sum(e["share_percent"] for e in top_exporting[:3]), 1)
    supply_concentration_top5 = round(sum(e["share_percent"] for e in top_exporting[:5]), 1)
    supply_concentration_top10 = min(95, supply_concentration_top5 + rng.uniform(10, 18))
    
    # Competition scores
    competition_score_exporters = "High" if len(top_exporting) > 4 else "Medium"
    competition_score_concentration = "High" if supply_concentration_top3 > 55 else "Medium" if supply_concentration_top3 > 40 else "Low"
    competition_score_price = "High" if (price_competitiveness[0]["avg_export_price_per_ton"] - price_competitiveness[-1]["avg_export_price_per_ton"]) > price_base * 0.5 else "Medium"
    
    comp_score_values = {"Low": 2, "Medium": 5, "High": 8}
    overall_competition_score = round(
        (comp_score_values[competition_score_exporters] + 
         comp_score_values[competition_score_concentration] + 
         comp_score_values[competition_score_price]) / 3, 1
    )
    competition_level = "Very High" if overall_competition_score >= 7 else "High" if overall_competition_score >= 5.5 else "Medium" if overall_competition_score >= 3.5 else "Low"
    
    return {
        "global_export_value_billion": round(total_export, 2),
        "exporting_countries_count": rng.randint(75, 120),
        "top_exporter": top_exporter["country"],
        "top_5_exporters_share": supply_concentration_top5,
        "export_trend_10_years": export_trend_10_years,
        "market_share_distribution": market_share_distribution,
        "buyer_supplier_gaps": buyer_supplier_gaps,
        "price_competitiveness": price_competitiveness,
        "competitive_positioning": competitive_positioning,
        "supply_concentration_top3": supply_concentration_top3,
        "supply_concentration_top5": supply_concentration_top5,
        "supply_concentration_top10": round(supply_concentration_top10, 1),
        "competition_score_exporters": competition_score_exporters,
        "competition_score_concentration": competition_score_concentration,
        "competition_score_price": competition_score_price,
        "overall_competition_score": overall_competition_score,
        "competition_level": competition_level,
    }


def _build_major_applications(product_name: str, market_analysis: dict, rng) -> list:
    """Build major applications from LLM data."""
    # Try new simplified format first
    llm_apps = market_analysis.get("applications", [])
    if isinstance(llm_apps, list) and len(llm_apps) >= 2:
        return [
            {
                "application_end_use_industry": app.get("industry", f"{product_name} Industry"),
                "how_the_product_is_used": app.get("use", f"{product_name} is used in this industry."),
                "required_properties": "Quality consistency, compliance documentation",
                "typical_buyer_type": app.get("buyers", "Industrial buyers, distributors"),
                "key_markets": "USA, Germany, UAE",
            }
            for app in llm_apps[:5]
        ]
    
    # Fallback to old format
    llm_apps = market_analysis.get("major_applications", [])
    if isinstance(llm_apps, list) and len(llm_apps) >= 3:
        return [
            {
                "application_end_use_industry": app.get("industry", f"{product_name} Industry"),
                "how_the_product_is_used": app.get("how_used", f"{product_name} is used in this industry for core applications."),
                "required_properties": app.get("properties_needed", "Quality consistency, compliance documentation"),
                "typical_buyer_type": app.get("buyer_type", "Industrial buyers, distributors"),
                "key_markets": app.get("key_markets", "USA, Germany, UAE"),
            }
            for app in llm_apps[:5]
        ]
    
    return [
        {
            "application_end_use_industry": "Food Processing",
            "how_the_product_is_used": f"{product_name} is used as a core ingredient for flavor, functionality, and product differentiation.",
            "required_properties": "Consistent quality, moisture control, food-grade compliance",
            "typical_buyer_type": "Food manufacturers and private-label processors",
            "key_markets": "USA, Germany, UAE",
        },
        {
            "application_end_use_industry": "Retail & Consumer Goods",
            "how_the_product_is_used": f"{product_name} used in branded and private-label packs for supermarkets and e-commerce.",
            "required_properties": "Shelf stability, retail packaging, traceability",
            "typical_buyer_type": "Retail chains and import distributors",
            "key_markets": "UK, Netherlands, Japan",
        },
        {
            "application_end_use_industry": "Hospitality / HoReCa",
            "how_the_product_is_used": f"{product_name} used in high-volume culinary operations.",
            "required_properties": "Standardized grade, bulk supply consistency",
            "typical_buyer_type": "Hotel supply vendors and foodservice aggregators",
            "key_markets": "UAE, Singapore, France",
        },
        {
            "application_end_use_industry": "Industrial Manufacturing",
            "how_the_product_is_used": f"{product_name} applied in industrial formulations and processing.",
            "required_properties": "Particle consistency, stable sourcing, documentation",
            "typical_buyer_type": "Industrial ingredient houses",
            "key_markets": "Germany, Poland, Turkey",
        },
        {
            "application_end_use_industry": "Specialty & Wellness",
            "how_the_product_is_used": f"{product_name} used in wellness-oriented formulations.",
            "required_properties": "Purity, lab-tested quality, certification readiness",
            "typical_buyer_type": "Specialty importers and wellness brands",
            "key_markets": "USA, Canada, Australia",
        },
    ]


def _process_certifications(product_name: str, market_analysis: dict) -> list:
    """Process certifications from LLM data."""
    # Try new simplified format first
    llm_certs = market_analysis.get("certifications", [])
    if isinstance(llm_certs, list) and len(llm_certs) >= 2:
        return [
            {
                "certification": cert.get("name", "Industry Standard"),
                "required_in": cert.get("markets", "Global"),
                "industry": f"{product_name} Industry",
                "why_required": cert.get("reason", "Compliance requirement"),
                "how_to_obtain": "Third-party certification body",
            }
            for cert in llm_certs[:6]
        ]
    
    # Fallback to old format
    llm_certs = market_analysis.get("certifications_required", [])
    if isinstance(llm_certs, list) and len(llm_certs) >= 3:
        return [
            {
                "certification": cert.get("certification", "Industry Standard"),
                "required_in": cert.get("required_in", "Global"),
                "industry": cert.get("industry", f"{product_name} Industry"),
                "why_required": cert.get("why_required", "Compliance requirement"),
                "how_to_obtain": cert.get("how_to_obtain", "Third-party certification body"),
            }
            for cert in llm_certs[:6]
        ]
    
    return [
        {"certification": "ISO 9001", "required_in": "Global", "industry": f"{product_name} Manufacturing", "why_required": f"Quality management for {product_name} production", "how_to_obtain": "Accredited certification body audit"},
        {"certification": "ISO 14001", "required_in": "EU, USA, Japan", "industry": f"{product_name} Industry", "why_required": f"Environmental management for {product_name} facilities", "how_to_obtain": "Environmental compliance audit"},
        {"certification": "BIS Certification", "required_in": "India Export", "industry": f"{product_name} Export", "why_required": f"Indian standards for {product_name}", "how_to_obtain": "Bureau of Indian Standards application"},
        {"certification": "CE Marking", "required_in": "European Union", "industry": f"{product_name} Trade", "why_required": f"EU market access for {product_name}", "how_to_obtain": "Conformity assessment procedure"},
        {"certification": "FDA Registration", "required_in": "United States", "industry": f"{product_name} Import", "why_required": f"US import clearance for {product_name}", "how_to_obtain": "FDA facility registration"},
    ]


def _process_trade_shows(product_name: str, market_analysis: dict) -> list:
    """Process trade shows from LLM data."""
    # Try new simplified format first
    llm_shows = market_analysis.get("trade_shows", [])
    if isinstance(llm_shows, list) and len(llm_shows) >= 2:
        return [
            {
                "trade_show": show.get("name", f"{product_name} Trade Event"),
                "industry": f"{product_name} Industry",
                "location": show.get("location", "International"),
                "month": show.get("month", "TBD"),
                "organizer": "Industry Association",
                "website": "https://example.com",
                "importance": f"Key event for {product_name} industry.",
            }
            for show in llm_shows[:8]
        ]
    
    # Fallback to old format
    llm_shows = market_analysis.get("key_trade_shows", [])
    if isinstance(llm_shows, list) and len(llm_shows) >= 4:
        return [
            {
                "trade_show": show.get("trade_show", f"{product_name} Trade Event"),
                "industry": show.get("industry", "General Trade"),
                "location": show.get("location", "International"),
                "month": show.get("month", "TBD"),
                "organizer": show.get("organizer", "Industry Association"),
                "website": show.get("website", "https://example.com"),
                "importance": show.get("importance", f"Key event for {product_name} industry."),
            }
            for show in llm_shows[:8]
        ]
    
    return [
        {"trade_show": f"{product_name} International Expo", "industry": f"{product_name} Industry", "location": "Dubai, UAE", "month": "February", "organizer": "Global Trade Events", "website": "https://example.com", "importance": f"Major {product_name} sourcing event."},
        {"trade_show": f"Global {product_name} Summit", "industry": f"{product_name} Trade", "location": "Frankfurt, Germany", "month": "May", "organizer": "Industry Council", "website": "https://example.com", "importance": f"European hub for {product_name} importers."},
        {"trade_show": f"{product_name} Asia Connect", "industry": f"{product_name} Manufacturing", "location": "Singapore", "month": "September", "organizer": "Asia Trade Group", "website": "https://example.com", "importance": f"APAC buyer access for {product_name}."},
        {"trade_show": f"Americas {product_name} Fair", "industry": f"{product_name} Distribution", "location": "Chicago, USA", "month": "October", "organizer": "Trade Americas", "website": "https://example.com", "importance": f"North American market entry."},
        {"trade_show": f"India {product_name} Expo", "industry": f"{product_name} Export", "location": "Mumbai, India", "month": "January", "organizer": "Export Promotion Council", "website": "https://example.com", "importance": f"Indian exporters showcase."},
        {"trade_show": f"{product_name} World Congress", "industry": f"{product_name} Global Trade", "location": "London, UK", "month": "March", "organizer": "World Trade Forum", "website": "https://example.com", "importance": f"Premium B2B networking."},
    ]


def _build_export_opportunities(product_name: str, top_importing: list, rng) -> tuple:
    """Build export opportunities and country ranking."""
    logistics_base_by_country = {
        "United States": 6.5,
        "Germany": 7.2,
        "China": 8.0,
        "UAE": 8.7,
        "Japan": 7.3,
        "Netherlands": 7.1,
        "United Kingdom": 7.0,
    }
    
    export_opportunities = []
    for row in top_importing:
        demand_score = round(min(10.0, max(4.5, (row["import_value_usd_billion"] / 1.6) + (row["growth_percent"] / 3.5))), 1)
        competition_score = round(min(10.0, max(4.0, rng.uniform(5.5, 8.8))), 1)
        logistics_score = round(logistics_base_by_country.get(row["country"], 6.8), 1)
        overall_score = round((0.5 * demand_score) + (0.3 * competition_score) + (0.2 * logistics_score), 1)
        
        export_opportunities.append({
            "target_country": row["country"],
            "opportunity": f"High-growth import demand with room for premium or value-segment positioning in {product_name}.",
            "buyer_segments": "Import distributors, private label brands, industrial processors",
            "import_dependency": "High",
            "typical_order_size": "1-2 x 20ft containers",
            "frequency": "Monthly / Bi-monthly",
            "demand_score": demand_score,
            "competition_score": competition_score,
            "logistics_score": logistics_score,
            "overall_score": overall_score,
            "market_entry_tip": "Start with pilot shipment + compliance dossier and secure one anchor distributor.",
        })
    
    ranked_opportunities = sorted(export_opportunities, key=lambda x: x["overall_score"], reverse=True)
    country_ranking = []
    for index, row in enumerate(ranked_opportunities, start=1):
        country_ranking.append({
            "rank": index,
            "country": row["target_country"],
            "score": row["overall_score"],
            "key_industries": "Food Processing, Retail, Hospitality",
            "why_attractive": "Strong import demand, active buyer ecosystem, and scalable B2B potential.",
        })
    
    return export_opportunities, country_ranking


async def get_current_user(token: str = Depends(oauth2_scheme)) -> UserResponse:
    user = await _decode_user_from_token(token, raise_on_error=True)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


async def get_optional_user(token: Optional[str] = Depends(optional_oauth2_scheme)) -> Optional[UserResponse]:
    if not token:
        return None
    return await _decode_user_from_token(token, raise_on_error=False)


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
async def generate_report(
    payload: GenerateReportRequest,
    current_user: Optional[UserResponse] = Depends(get_optional_user),
):
    session_owner = current_user.id if current_user else "guest"
    try:
        report_content = await _generate_detailed_report(payload.product_name.strip(), session_owner)
    except ValueError as exc:
        logger.warning("Report generation failed: %s", str(exc), extra={"session_owner": session_owner})
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        if "Budget has been exceeded" in str(exc):
            raise HTTPException(
                status_code=402,
                detail="AI key budget exceeded. Please add balance to your universal key and try again.",
            ) from exc
        logger.exception("Failed to generate export report", exc_info=exc)
        raise HTTPException(status_code=502, detail="Unable to generate report. Please try again.") from exc

    report_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user.id if current_user else None,
        "product_name": payload.product_name.strip(),
        "report": report_content.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "saved_to_history": bool(current_user),
    }

    if current_user:
        await db.reports.insert_one(report_doc.copy())

    return ReportResponse(**report_doc)


# ==================== PRODUCT VALIDATION ====================

@api_router.post("/products/validate", response_model=ProductValidationResponse)
async def validate_product(payload: ProductValidationRequest):
    """
    Validate a product name or HS code and return structured product information.
    Returns is_valid=True with product details if valid, or is_valid=False with error message.
    """
    input_text = payload.input_text.strip()
    
    if len(input_text) < 2:
        return ProductValidationResponse(
            is_valid=False,
            error_message="Please enter at least 2 characters."
        )
    
    try:
        # Use LLM to validate and get product information
        chat = LlmChat(
            api_key=emergent_llm_key,
            session_id=str(uuid.uuid4()),
            system_message="You are a trade product identification expert. Analyze inputs and identify tradeable products or HS codes."
        ).with_model("openai", "gpt-5.2").with_params(max_tokens=500)
        
        validation_prompt = f"""Analyze the user input and determine if it represents a valid tradeable product or HS code.

User Input: "{input_text}"

INSTRUCTIONS:
1. If the input is an HS code (2-10 digit number), identify the product it represents
2. If the input is a product name, validate it's a real tradeable product (commodity, manufactured good, raw material, etc.)
3. REJECT inputs that are:
   - Random characters or gibberish (e.g., "asdfg", "xyz123")
   - Non-tradeable concepts (e.g., "love", "happiness", "weather")
   - Generic terms that are too vague (e.g., "stuff", "things")
   - Offensive or inappropriate content

Return a JSON response in this EXACT format:
{{
    "is_valid": true/false,
    "product_name": "Proper Product Name (capitalized, standard trade terminology)",
    "hs_code": "6-digit HS code (or best match chapter code if exact not determinable)",
    "description": "One sentence description of the product for export context",
    "error_message": "Only if is_valid=false, explain why the input is not valid"
}}

EXAMPLES:
- Input: "coffee" → {{"is_valid": true, "product_name": "Coffee", "hs_code": "090111", "description": "Roasted or unroasted coffee beans, a globally traded agricultural commodity.", "error_message": ""}}
- Input: "090111" → {{"is_valid": true, "product_name": "Coffee (Not Roasted, Not Decaffeinated)", "hs_code": "090111", "description": "Green coffee beans, one of the most traded agricultural commodities worldwide.", "error_message": ""}}
- Input: "asdfgh" → {{"is_valid": false, "product_name": "", "hs_code": "", "description": "", "error_message": "This does not appear to be a valid product name or HS code. Please enter a real product like 'Coffee', 'Steel Pipes', or an HS code like '090111'."}}

Return ONLY the JSON object, no additional text."""

        response = await chat.send_message(UserMessage(text=validation_prompt))
        response_text = response if isinstance(response, str) else getattr(response, "text", str(response))
        
        # Remove markdown code blocks if present
        if response_text.startswith("```"):
            response_text = re.sub(r'^```(?:json)?\s*', '', response_text)
            response_text = re.sub(r'\s*```$', '', response_text)
        
        try:
            result = json.loads(response_text)
            
            return ProductValidationResponse(
                is_valid=result.get("is_valid", False),
                product_name=result.get("product_name", ""),
                hs_code=result.get("hs_code", ""),
                description=result.get("description", ""),
                error_message=result.get("error_message", "")
            )
        except json.JSONDecodeError:
            logger.error(f"Failed to parse validation response: {response_text}")
            return ProductValidationResponse(
                is_valid=False,
                error_message="Unable to validate product. Please try a different product name or HS code."
            )
            
    except Exception as e:
        logger.error(f"Product validation error: {str(e)}")
        return ProductValidationResponse(
            is_valid=False,
            error_message="Validation service temporarily unavailable. Please try again."
        )


# ==================== PROGRESSIVE REPORT GENERATION ====================

@api_router.post("/reports/start-session", response_model=ReportSessionResponse)
async def start_report_session(payload: GenerateReportRequest, request: Request):
    """Start a new progressive report generation session."""
    session_id = str(uuid.uuid4())
    product_name = payload.product_name.strip()
    hs_code = payload.hs_code.strip() if payload.hs_code else ""
    product_description = payload.product_description.strip() if payload.product_description else ""
    
    # Capture user location from request headers (Cloudflare, X-Forwarded-For, or direct IP)
    user_location = None
    try:
        # Try various headers for location/IP
        cf_country = request.headers.get("CF-IPCountry")
        cf_city = request.headers.get("CF-IPCity")
        x_forwarded_for = request.headers.get("X-Forwarded-For")
        x_real_ip = request.headers.get("X-Real-IP")
        client_ip = request.client.host if request.client else None
        
        location_parts = []
        if cf_city:
            location_parts.append(cf_city)
        if cf_country:
            location_parts.append(cf_country)
        
        if location_parts:
            user_location = ", ".join(location_parts)
        elif x_forwarded_for:
            user_location = f"IP: {x_forwarded_for.split(',')[0].strip()}"
        elif x_real_ip:
            user_location = f"IP: {x_real_ip}"
        elif client_ip:
            user_location = f"IP: {client_ip}"
    except Exception:
        user_location = None
    
    # Initialize session with all sections in pending state
    sections = [
        SectionStatus(
            section_id=sec["id"],
            section_name=sec["name"],
            status="pending",
            data=None,
            error=None,
            retry_count=0
        )
        for sec in REPORT_SECTIONS
    ]
    
    # Create seed for consistent random generation
    seed = int(hashlib.sha256(product_name.lower().encode()).hexdigest()[:8], 16)
    
    session_data = {
        "product_name": product_name,
        "hs_code": hs_code,
        "product_description": product_description,
        "sections": {sec.section_id: sec.model_dump() for sec in sections},
        "created_at": datetime.now(timezone.utc).isoformat(),
        "seed": seed,
        "accumulated_data": {},  # Store data from previous sections for building report
        "user_location": user_location,  # Store user location for notification
    }
    
    # Store in memory
    report_sessions[session_id] = session_data
    
    # Persist to MongoDB for resilience
    try:
        await sessions_collection.update_one(
            {"_id": session_id},
            {"$set": session_data},
            upsert=True
        )
    except Exception as e:
        logger.warning(f"Failed to persist session to MongoDB: {str(e)[:100]}")
    
    logger.info(f"Started report session {session_id} for product: {product_name} (HS: {hs_code})")
    
    return ReportSessionResponse(
        session_id=session_id,
        product_name=product_name,
        sections=sections,
        created_at=session_data["created_at"]
    )


@api_router.get("/reports/session/{session_id}", response_model=ReportSessionResponse)
async def get_report_session(session_id: str):
    """Get current status of all sections in a report session."""
    # Try in-memory first
    if session_id not in report_sessions:
        # Try to load from MongoDB
        try:
            session_doc = await sessions_collection.find_one({"_id": session_id})
            if session_doc:
                del session_doc["_id"]  # Remove MongoDB _id
                report_sessions[session_id] = session_doc
            else:
                raise HTTPException(status_code=404, detail="Session not found or expired. Please start a new report.")
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Failed to load session from MongoDB: {str(e)[:100]}")
            raise HTTPException(status_code=404, detail="Session not found or expired. Please start a new report.")
    
    session = report_sessions[session_id]
    sections = [SectionStatus(**sec) for sec in session["sections"].values()]
    sections.sort(key=lambda x: next((s["order"] for s in REPORT_SECTIONS if s["id"] == x.section_id), 99))
    
    return ReportSessionResponse(
        session_id=session_id,
        product_name=session["product_name"],
        sections=sections,
        created_at=session["created_at"]
    )


@api_router.post("/reports/generate-section", response_model=SectionResponse)
async def generate_section(payload: GenerateSectionRequest, background_tasks: BackgroundTasks):
    """Generate a specific section of the report. Uses background task to avoid timeout."""
    session_id = payload.session_id
    section_id = payload.section_id
    
    # Try in-memory first, then MongoDB
    if session_id not in report_sessions:
        try:
            session_doc = await sessions_collection.find_one({"_id": session_id})
            if session_doc:
                del session_doc["_id"]
                report_sessions[session_id] = session_doc
            else:
                raise HTTPException(status_code=404, detail="Session not found or expired. Please start a new report.")
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Failed to load session from MongoDB: {str(e)[:100]}")
            raise HTTPException(status_code=404, detail="Session not found or expired. Please start a new report.")
    
    session = report_sessions[session_id]
    if section_id not in session["sections"]:
        raise HTTPException(status_code=404, detail="Section not found")
    
    # Check if section is already completed or processing
    current_status = session["sections"][section_id].get("status", "pending")
    if current_status == "completed":
        return SectionResponse(
            session_id=session_id,
            section_id=section_id,
            section_name=next((s["name"] for s in REPORT_SECTIONS if s["id"] == section_id), section_id),
            status="completed",
            data=session["sections"][section_id].get("data")
        )
    
    if current_status == "generating":
        # Already processing, return current status
        return SectionResponse(
            session_id=session_id,
            section_id=section_id,
            section_name=next((s["name"] for s in REPORT_SECTIONS if s["id"] == section_id), section_id),
            status="generating",
            data=None
        )
    
    # Mark as generating and start background task
    session["sections"][section_id]["status"] = "generating"
    
    # Persist status change
    try:
        await sessions_collection.update_one(
            {"_id": session_id},
            {"$set": {f"sections.{section_id}.status": "generating"}}
        )
    except Exception:
        pass
    
    # Start generation in background
    background_tasks.add_task(_generate_section_background, session_id, section_id)
    
    return SectionResponse(
        session_id=session_id,
        section_id=section_id,
        section_name=next((s["name"] for s in REPORT_SECTIONS if s["id"] == section_id), section_id),
        status="generating",
        data=None
    )


async def _generate_section_background(session_id: str, section_id: str):
    """Background task to generate section - runs asynchronously."""
    try:
        if session_id not in report_sessions:
            # Try to load from MongoDB
            session_doc = await sessions_collection.find_one({"_id": session_id})
            if session_doc:
                del session_doc["_id"]
                report_sessions[session_id] = session_doc
            else:
                logger.error(f"Session {session_id} not found for background generation")
                return
        
        session = report_sessions[session_id]
        product_name = session["product_name"]
        hs_code = session.get("hs_code", "")
        product_description = session.get("product_description", "")
        seed = session["seed"]
        rng = random.Random(seed)
        base_session_id = f"progressive-{session_id}"
        
        product_context = {
            "name": product_name,
            "hs_code": hs_code,
            "description": product_description
        }
        
        section_data = None
        section_name = next((s["name"] for s in REPORT_SECTIONS if s["id"] == section_id), section_id)
        
        # Generate section based on section_id
        if section_id == "product_basics":
            section_data = await _generate_product_basics_section(product_context, base_session_id, rng)
        elif section_id == "demand_intelligence":
            section_data = await _generate_demand_intelligence_section(product_context, base_session_id)
        elif section_id == "competitive_landscape":
            section_data = await _generate_competitive_landscape_section(product_context, base_session_id)
        elif section_id == "export_readiness":
            section_data = await _generate_export_readiness_section(product_context, base_session_id)
        elif section_id == "trade_development":
            section_data = await _generate_trade_development_section(product_context, base_session_id)
        elif section_id == "export_strategy":
            section_data = await _generate_export_strategy_section(product_context, base_session_id)
        elif section_id == "buyer_discovery":
            section_data = await _generate_buyer_discovery_section(product_context, base_session_id)
        elif section_id == "altus_connect_help":
            section_data = await _generate_altus_connect_help_section(product_context, base_session_id)
        else:
            section_data = {"error": f"Unknown section: {section_id}"}
        
        # Update session with completed data
        session["sections"][section_id]["status"] = "completed"
        session["sections"][section_id]["data"] = section_data
        session["accumulated_data"][section_id] = section_data
        
        # Persist to MongoDB
        try:
            await sessions_collection.update_one(
                {"_id": session_id},
                {"$set": {
                    f"sections.{section_id}": session["sections"][section_id],
                    f"accumulated_data.{section_id}": section_data
                }}
            )
        except Exception as e:
            logger.warning(f"Failed to persist section to MongoDB: {str(e)[:100]}")
        
        logger.info(f"Background: Section {section_id} completed for session {session_id}")
        
        # If this is the last section (altus_connect_help), send email notification
        if section_id == "altus_connect_help":
            await _send_report_generation_notification(session_id, product_name, session.get("user_location"))
        
    except Exception as e:
        logger.error(f"Background generation failed for {section_id}: {str(e)[:200]}")
        if session_id in report_sessions:
            report_sessions[session_id]["sections"][section_id]["status"] = "failed"
            report_sessions[session_id]["sections"][section_id]["error"] = str(e)[:200]
            try:
                await sessions_collection.update_one(
                    {"_id": session_id},
                    {"$set": {
                        f"sections.{section_id}.status": "failed",
                        f"sections.{section_id}.error": str(e)[:200]
                    }}
                )
            except Exception:
                pass


async def _send_report_generation_notification(session_id: str, product_name: str, user_location: str = None):
    """Send email notification when a report is generated."""
    try:
        location_info = f"User Location: {user_location}" if user_location else "User Location: Not available"
        timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }}
                .header {{ background: linear-gradient(135deg, #2563eb, #1e40af); padding: 25px; text-align: center; border-radius: 8px 8px 0 0; }}
                .header h1 {{ color: white; margin: 0; font-size: 24px; }}
                .content {{ padding: 30px; background: #f8fafc; border: 1px solid #e2e8f0; }}
                .product-name {{ font-size: 20px; color: #2563eb; font-weight: bold; margin: 15px 0; padding: 15px; background: white; border-radius: 8px; border-left: 4px solid #2563eb; }}
                .info-row {{ padding: 10px 0; border-bottom: 1px solid #e2e8f0; }}
                .info-label {{ font-weight: bold; color: #64748b; }}
                .footer {{ text-align: center; padding: 20px; font-size: 12px; color: #64748b; }}
            </style>
        </head>
        <body>
            <div class="header">
                <h1>New Report Generated</h1>
            </div>
            <div class="content">
                <p>A new Global Export Opportunity Report has been generated on Altus Connect.</p>
                
                <div class="product-name">
                    Product: {product_name}
                </div>
                
                <div class="info-row">
                    <span class="info-label">Session ID:</span> {session_id}
                </div>
                <div class="info-row">
                    <span class="info-label">Generated At:</span> {timestamp}
                </div>
                <div class="info-row">
                    <span class="info-label">{location_info}</span>
                </div>
                
                <p style="margin-top: 25px;">
                    This report includes comprehensive export intelligence including market analysis, 
                    buyer discovery, compliance requirements, and trade development resources.
                </p>
            </div>
            <div class="footer">
                This notification was sent from Altus Connect Export Intelligence Platform<br>
                www.altusconnect.com
            </div>
        </body>
        </html>
        """
        
        params = {
            "from": "Altus Connect <onboarding@resend.dev>",
            "to": REPORT_NOTIFICATION_EMAILS,
            "subject": f"New Report Generated: {product_name}",
            "html": html_content
        }
        
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Report generation notification sent for product: {product_name}")
        
    except Exception as e:
        # Log error but don't fail - report is already generated
        logger.error(f"Failed to send report generation notification: {str(e)}")


# Keep the old synchronous endpoint for polling status
@api_router.get("/reports/section-status/{session_id}/{section_id}")
async def get_section_status(session_id: str, section_id: str):
    """Poll for section generation status."""
    if session_id not in report_sessions:
        try:
            session_doc = await sessions_collection.find_one({"_id": session_id})
            if session_doc:
                del session_doc["_id"]
                report_sessions[session_id] = session_doc
            else:
                raise HTTPException(status_code=404, detail="Session not found")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=404, detail="Session not found")
    
    session = report_sessions[session_id]
    if section_id not in session["sections"]:
        raise HTTPException(status_code=404, detail="Section not found")
    
    section = session["sections"][section_id]
    return SectionResponse(
        session_id=session_id,
        section_id=section_id,
        section_name=next((s["name"] for s in REPORT_SECTIONS if s["id"] == section_id), section_id),
        status=section.get("status", "pending"),
        data=section.get("data"),
        error=section.get("error")
    )


# Section-specific generation functions
async def _generate_product_basics_section(product_context: dict, session_id: str, rng) -> dict:
    """Generate Product Overview section with LLM."""
    product_name = product_context["name"]
    known_hs_code = product_context.get("hs_code", "")
    known_description = product_context.get("description", "")
    
    llm_data = await _get_product_basics(product_name, known_hs_code, known_description, f"{session_id}-basics")
    
    # Use known HS code from user input if available, else use LLM's response
    hs_code = known_hs_code if known_hs_code else str(llm_data.get("hs_code", ""))
    if not hs_code or hs_code == "000000":
        hs_code = str(llm_data.get("hs_code", "N/A"))
    
    hs_chapter = str(llm_data.get("hs_chapter", hs_code[:2] if len(hs_code) >= 2 else ""))
    hs_heading = str(llm_data.get("hs_heading", hs_code[:4] if len(hs_code) >= 4 else ""))
    
    variants = llm_data.get("variants", [])
    if not isinstance(variants, list) or len(variants) < 2:
        variants = [
            {"variant": f"Standard {product_name}", "application": "General industrial use"},
            {"variant": f"Premium {product_name}", "application": "Food and retail markets"},
            {"variant": f"Export Grade {product_name}", "application": "International trade"},
        ]
    
    # Get top producing countries from LLM
    top_producing_countries = llm_data.get("top_producing_countries", [])
    if not isinstance(top_producing_countries, list) or len(top_producing_countries) < 3:
        top_producing_countries = []
    
    # Get consuming industries from LLM  
    consuming_industries = llm_data.get("consuming_industries", [])
    if not isinstance(consuming_industries, list) or len(consuming_industries) < 3:
        consuming_industries = []
    
    # Get major applications from LLM
    major_applications = llm_data.get("major_applications", [])
    if not isinstance(major_applications, list) or len(major_applications) < 3:
        major_applications = []
    
    # Get commercial forms from LLM
    commercial_forms = llm_data.get("commercial_forms", [])
    if not isinstance(commercial_forms, list):
        commercial_forms = []
    
    return {
        "executive_summary": llm_data.get("executive_summary", f"{product_name} presents significant global export potential."),
        "product_summary": llm_data.get("product_summary", llm_data.get("product_description", f"{product_name} is a globally traded commodity.")),
        "product_description": llm_data.get("product_description", f"{product_name} is a globally traded commodity."),
        "hs_code_primary": hs_code,
        "hs_code_hierarchy": [
            {"level": "Chapter", "code": hs_chapter, "description": llm_data.get("hs_chapter_desc", f"{product_name} Products")},
            {"level": "Heading", "code": hs_heading, "description": llm_data.get("hs_heading_desc", f"{product_name} and Derivatives")},
            {"level": "Subheading", "code": hs_code, "description": product_name},
        ],
        "physical_form": llm_data.get("physical_form", rng.choice(["Powder", "Granules", "Solid"])),
        "color": llm_data.get("color", rng.choice(["White", "Brown", "Natural"])),
        "source": llm_data.get("source", rng.choice(["Agricultural", "Industrial"])),
        "chemical_formula": llm_data.get("chemical_formula"),
        "variants": variants[:4],
        "commercial_forms": commercial_forms[:5],
        "top_producing_countries": top_producing_countries[:7],
        "consuming_industries": consuming_industries[:7],
        "major_applications": major_applications[:7],
    }


async def _generate_trade_data_section(product_context: dict, session_id: str, rng) -> dict:
    """Generate Trade Intelligence section with LLM."""
    product_name = product_context["name"]
    known_hs_code = product_context.get("hs_code", "")
    known_description = product_context.get("description", "")
    
    llm_data = await _get_trade_data(product_name, known_hs_code, known_description, f"{session_id}-trade")
    
    # Process importing countries
    llm_importers = llm_data.get("top_importing_countries", [])
    if isinstance(llm_importers, list) and len(llm_importers) >= 3:
        raw_values = [float(c.get("import_value_billion", rng.uniform(1, 5))) for c in llm_importers[:5]]
        total = sum(raw_values)
        top_importing = []
        for i, c in enumerate(llm_importers[:5]):
            value = raw_values[i]
            share = round((value / total) * 100, 1) if total > 0 else 20.0
            top_importing.append({
                "country": c.get("country", f"Country {i+1}"),
                "import_value_usd_billion": round(value, 2),
                "growth_percent": round(float(c.get("growth_percent", rng.uniform(3, 12))), 1),
                "share_percent": share,
            })
        top_importing.sort(key=lambda x: x["import_value_usd_billion"], reverse=True)
    else:
        raise ValueError("Unable to get importing countries data")
    
    # Process exporting countries
    llm_exporters = llm_data.get("top_exporting_countries", [])
    if isinstance(llm_exporters, list) and len(llm_exporters) >= 3:
        raw_values = [float(c.get("export_value_billion", rng.uniform(1, 5))) for c in llm_exporters[:5]]
        total = sum(raw_values)
        top_exporting = []
        for i, c in enumerate(llm_exporters[:5]):
            value = raw_values[i]
            share = round((value / total) * 100, 1) if total > 0 else 20.0
            top_exporting.append({
                "country": c.get("country", f"Country {i+1}"),
                "export_value_usd_billion": round(value, 2),
                "share_percent": share,
            })
        top_exporting.sort(key=lambda x: x["export_value_usd_billion"], reverse=True)
    else:
        raise ValueError("Unable to get exporting countries data")
    
    # Process buyer industries
    llm_industries = llm_data.get("buyer_industries", [])
    if isinstance(llm_industries, list) and len(llm_industries) >= 3:
        raw_shares = [float(c.get("share_percent", rng.uniform(10, 30))) for c in llm_industries[:5]]
        total = sum(raw_shares)
        buyer_industries = [
            {"industry": c.get("industry", f"Industry {i+1}"), "share_percent": round((raw_shares[i] / total) * 100, 1)}
            for i, c in enumerate(llm_industries[:5])
        ]
    else:
        buyer_industries = [
            {"industry": f"{product_name} Processing", "share_percent": 35.0},
            {"industry": "Manufacturing", "share_percent": 25.0},
            {"industry": "Retail & Distribution", "share_percent": 20.0},
            {"industry": "Industrial", "share_percent": 12.0},
            {"industry": "Other", "share_percent": 8.0},
        ]
    
    # Pricing
    avg_price = float(llm_data.get("avg_price_per_ton", rng.uniform(1000, 3000)))
    
    return {
        "top_importing_countries": top_importing,
        "top_exporting_countries": top_exporting,
        "buyer_industries": buyer_industries,
        "global_market_value_billion": float(llm_data.get("global_market_value_billion", sum(c["import_value_usd_billion"] for c in top_importing) * 2.2)),
        "market_cagr_percent": float(llm_data.get("market_cagr_percent", rng.uniform(4, 8))),
        "avg_price_per_ton": round(avg_price, 0),
        "min_price_per_ton": round(float(llm_data.get("min_price_per_ton", avg_price * 0.7)), 0),
        "max_price_per_ton": round(float(llm_data.get("max_price_per_ton", avg_price * 1.4)), 0),
        "total_import_value": round(sum(c["import_value_usd_billion"] for c in top_importing), 2),
        "total_export_value": round(sum(c["export_value_usd_billion"] for c in top_exporting), 2),
    }


async def _generate_market_analysis_section(product_context: dict, session_id: str, rng) -> dict:
    """Generate Market Analysis section with LLM."""
    product_name = product_context["name"]
    known_hs_code = product_context.get("hs_code", "")
    known_description = product_context.get("description", "")
    
    llm_data = await _get_market_analysis(product_name, known_hs_code, known_description, f"{session_id}-analysis")
    
    return {
        "barriers": llm_data.get("barriers", f"{product_name} manufacturers face quality and compliance challenges."),
        "govt_support": llm_data.get("govt_support", f"Indian {product_name} exporters can leverage export schemes."),
        "readiness": llm_data.get("readiness", f"To export {product_name}: production capacity, documentation, packaging."),
        "certifications": llm_data.get("certifications", []),
        "trade_shows": llm_data.get("trade_shows", []),
        "applications": llm_data.get("applications", []),
    }


async def _generate_demand_intelligence_section(product_context: dict, session_id: str) -> dict:
    """Generate Global Demand Intelligence section with LLM."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    known_hs_code = product_context.get("hs_code", "") if isinstance(product_context, dict) else ""
    known_description = product_context.get("description", "") if isinstance(product_context, dict) else ""
    
    try:
        llm_data = await _get_global_demand_intelligence(product_name, known_hs_code, known_description, f"{session_id}-demand")
        
        return {
            "top_consumer_countries": llm_data.get("top_consumer_countries", []),
            "key_market_trends": llm_data.get("key_market_trends", []),
            "top_importing_countries": llm_data.get("top_importing_countries", []),
            "import_trends_analysis": llm_data.get("import_trends_analysis", ""),
            "fastest_growing_markets": llm_data.get("fastest_growing_markets", []),
            "import_dependent_countries": llm_data.get("import_dependent_countries", []),
        }
    
    except Exception as e:
        logger.warning(f"Demand intelligence LLM call failed: {str(e)[:200]}. Using defaults.")
        return _default_demand_intelligence(product_name)


def _default_demand_intelligence(product_name: str) -> dict:
    """Default demand intelligence if LLM fails."""
    return {
        "top_consumer_countries": [
            {"rank": 1, "country": "United States", "market_size": "$2.5 billion", "notes": "Largest consumer market"},
            {"rank": 2, "country": "China", "market_size": "$1.8 billion", "notes": "Growing domestic consumption"},
            {"rank": 3, "country": "Germany", "market_size": "$900 million", "notes": "Premium market segment"},
            {"rank": 4, "country": "Japan", "market_size": "$750 million", "notes": "Quality-focused buyers"},
            {"rank": 5, "country": "United Kingdom", "market_size": "$600 million", "notes": "Established market"},
        ],
        "key_market_trends": [
            f"Growing health consciousness driving demand for natural {product_name} products",
            "Increasing preference for organic and sustainably sourced products",
            "Rising demand in food processing and nutraceutical industries",
            "E-commerce expansion enabling direct-to-consumer channels",
            "Regulatory tightening on quality and safety standards",
        ],
        "top_importing_countries": [
            {"country": "United States", "import_volume": "150,000 MT", "import_value": "$450 million"},
            {"country": "Germany", "import_volume": "85,000 MT", "import_value": "$280 million"},
            {"country": "United Kingdom", "import_volume": "65,000 MT", "import_value": "$195 million"},
            {"country": "Japan", "import_volume": "55,000 MT", "import_value": "$220 million"},
            {"country": "UAE", "import_volume": "45,000 MT", "import_value": "$135 million"},
        ],
        "import_trends_analysis": f"Global imports of {product_name} have grown at approximately 6-8% annually over the past decade, driven by increased consumption in developed markets and growing middle-class demand in emerging economies.",
        "fastest_growing_markets": [
            {"country": "Vietnam", "growth_rate": "28% CAGR", "reason": "Rising middle class and food industry growth"},
            {"country": "Poland", "growth_rate": "22% CAGR", "reason": "EU market access and processing industry"},
            {"country": "Mexico", "growth_rate": "18% CAGR", "reason": "Expanding food processing sector"},
        ],
        "import_dependent_countries": [
            {"country": "UAE", "import_dependency": "98%", "opportunity_level": "High"},
            {"country": "Singapore", "import_dependency": "95%", "opportunity_level": "High"},
            {"country": "Germany", "import_dependency": "85%", "opportunity_level": "Medium"},
        ],
    }


async def _generate_competitive_landscape_section(product_context: dict, session_id: str) -> dict:
    """Generate Competitive Landscape section with LLM."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    known_hs_code = product_context.get("hs_code", "") if isinstance(product_context, dict) else ""
    known_description = product_context.get("description", "") if isinstance(product_context, dict) else ""
    
    try:
        llm_data = await _get_competitive_landscape(product_name, known_hs_code, known_description, f"{session_id}-compete")
        
        return {
            "global_production_overview": llm_data.get("global_production_overview", ""),
            "top_producing_countries": llm_data.get("top_producing_countries", []),
            "top_exporting_countries": llm_data.get("top_exporting_countries", []),
        }
    
    except Exception as e:
        logger.warning(f"Competitive landscape LLM call failed: {str(e)[:200]}. Using defaults.")
        return _default_competitive_landscape(product_name)


def _default_competitive_landscape(product_name: str) -> dict:
    """Default competitive landscape if LLM fails."""
    return {
        "global_production_overview": f"{product_name} production is concentrated in a few key countries, with the top 3 producers accounting for over 80% of global supply. The supply chain involves multiple stages from cultivation/extraction to processing and export, with quality and compliance becoming increasingly important for market access.",
        "top_producing_countries": [
            {"country": "India", "production_volume": "850,000 MT", "global_share_percent": 75.0},
            {"country": "China", "production_volume": "95,000 MT", "global_share_percent": 8.5},
            {"country": "Indonesia", "production_volume": "55,000 MT", "global_share_percent": 5.0},
            {"country": "Vietnam", "production_volume": "35,000 MT", "global_share_percent": 3.0},
            {"country": "Thailand", "production_volume": "25,000 MT", "global_share_percent": 2.0},
        ],
        "top_exporting_countries": [
            {"country": "India", "export_volume": "320,000 MT", "export_value": "$780 million"},
            {"country": "China", "export_volume": "45,000 MT", "export_value": "$120 million"},
            {"country": "Vietnam", "export_volume": "25,000 MT", "export_value": "$65 million"},
            {"country": "Indonesia", "export_volume": "18,000 MT", "export_value": "$48 million"},
            {"country": "Thailand", "export_volume": "12,000 MT", "export_value": "$35 million"},
        ],
    }


def _build_demand_intelligence_section(product_context: dict, trade_data: dict, rng) -> dict:
    """Build Global Demand Intelligence from trade data."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    total_import = trade_data.get("total_import_value", 10.0)
    avg_price = trade_data.get("avg_price_per_ton", 1500)
    market_cagr = trade_data.get("market_cagr_percent", 5.0)
    
    # 10-year import trend
    base_value = total_import * 0.55
    import_trend = []
    for year_offset in range(10):
        year = 2015 + year_offset
        growth_factor = 1 + (year_offset * 0.065)
        value = round(base_value * growth_factor * rng.uniform(0.95, 1.05), 2)
        import_trend.append({"year": str(year), "import_value_usd_billion": value})
    
    # Seasonal demand
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    base_monthly = total_import * 1000 / 12
    seasonal_demand = []
    for i, month in enumerate(months):
        factor = 1.0 + 0.3 * math.sin((i - 2) * math.pi / 6)
        volume = round(base_monthly * factor * rng.uniform(0.9, 1.1), 1)
        intensity = "Peak" if factor > 1.2 else "High" if factor > 1.0 else "Medium" if factor > 0.85 else "Low"
        seasonal_demand.append({"month": month, "volume": volume, "intensity": intensity})
    
    # Fastest growing markets
    fastest_growing = [
        {"country": "Vietnam", "growth_percent": round(rng.uniform(35, 50), 0), "import_value_million": round(rng.uniform(250, 450), 0)},
        {"country": "Mexico", "growth_percent": round(rng.uniform(30, 45), 0), "import_value_million": round(rng.uniform(350, 550), 0)},
        {"country": "Poland", "growth_percent": round(rng.uniform(28, 40), 0), "import_value_million": round(rng.uniform(220, 380), 0)},
    ]
    
    # Import dependency
    import_dependency = [
        {"country": "UAE", "dependency_percent": rng.randint(95, 100), "domestic_production": "None"},
        {"country": "Singapore", "dependency_percent": rng.randint(90, 98), "domestic_production": "None"},
        {"country": "Germany", "dependency_percent": rng.randint(70, 88), "domestic_production": "Low"},
        {"country": "Japan", "dependency_percent": rng.randint(60, 75), "domestic_production": "Low"},
    ]
    
    return {
        "global_import_value_billion": round(total_import, 2),
        "global_import_volume_million_tons": round(total_import * rng.uniform(3.5, 5.5), 1),
        "average_import_price_per_ton": round(avg_price, 0),
        "importing_countries_count": rng.randint(145, 185),
        "import_growth_5_year_percent": round(rng.uniform(18, 32), 0),
        "import_cagr_percent": round(market_cagr, 1),
        "import_trend_10_years": import_trend,
        "fastest_growing_markets": fastest_growing,
        "seasonal_demand": seasonal_demand,
        "import_dependency": import_dependency,
        "demand_score": round(rng.uniform(7.5, 9.5), 1),
    }


def _build_competitive_landscape_section(product_context: dict, trade_data: dict, rng) -> dict:
    """Build Competitive Landscape from trade data."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    total_export = trade_data.get("total_export_value", 10.0)
    avg_price = trade_data.get("avg_price_per_ton", 1500)
    top_exporting = trade_data.get("top_exporting_countries", [])
    
    # 10-year export trend
    base_value = total_export * 0.5
    export_trend = []
    for year_offset in range(10):
        year = 2015 + year_offset
        growth_factor = 1 + (year_offset * 0.058)
        value = round(base_value * growth_factor * rng.uniform(0.92, 1.08), 2)
        export_trend.append({"year": str(year), "export_value_usd_billion": value})
    
    # Market share distribution
    market_share = [{"segment": c["country"], "share": c["share_percent"]} for c in top_exporting[:4]]
    others = max(0, 100 - sum(m["share"] for m in market_share))
    market_share.append({"segment": "Others", "share": round(others, 1)})
    
    # Price competitiveness
    price_tiers = [
        {"country": "Germany", "avg_price": round(avg_price * 1.35, 0), "tier": "Premium"},
        {"country": "Japan", "avg_price": round(avg_price * 1.25, 0), "tier": "Premium"},
        {"country": "USA", "avg_price": round(avg_price * 1.15, 0), "tier": "Competitive"},
        {"country": "Brazil", "avg_price": round(avg_price * 0.95, 0), "tier": "Competitive"},
        {"country": "China", "avg_price": round(avg_price * 0.78, 0), "tier": "Budget"},
        {"country": "India", "avg_price": round(avg_price * 0.72, 0), "tier": "Budget"},
    ]
    
    # Supply gaps
    supply_gaps = [
        {"country": "UAE", "demand_million": round(rng.uniform(350, 500), 0), "gap": "High Opportunity", "score": 9},
        {"country": "Singapore", "demand_million": round(rng.uniform(280, 420), 0), "gap": "High Opportunity", "score": 9},
        {"country": "Vietnam", "demand_million": round(rng.uniform(250, 380), 0), "gap": "High Opportunity", "score": 8},
        {"country": "Mexico", "demand_million": round(rng.uniform(350, 480), 0), "gap": "Medium Opportunity", "score": 7},
    ]
    
    top3_share = sum(c["share_percent"] for c in top_exporting[:3]) if len(top_exporting) >= 3 else 50
    
    return {
        "global_export_value_billion": round(total_export, 2),
        "exporting_countries_count": rng.randint(75, 120),
        "top_exporter": top_exporting[0]["country"] if top_exporting else "Unknown",
        "export_trend_10_years": export_trend,
        "market_share_distribution": market_share,
        "price_competitiveness": price_tiers,
        "supply_gaps": supply_gaps,
        "supply_concentration_top3": round(top3_share, 1),
        "competition_level": "High" if top3_share > 55 else "Medium",
        "competition_score": round(rng.uniform(6.0, 8.5), 1),
    }


def _build_export_opportunities_section(product_context: dict, trade_data: dict, rng) -> dict:
    """Build Export Opportunities from trade data."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    top_importing = trade_data.get("top_importing_countries", [])
    
    logistics_scores = {"United States": 6.5, "Germany": 7.2, "China": 8.0, "UAE": 8.7, "Japan": 7.3}
    
    opportunities = []
    for row in top_importing:
        demand = round(min(10, max(4.5, (row["import_value_usd_billion"] / 1.6) + (row["growth_percent"] / 3.5))), 1)
        competition = round(rng.uniform(5.5, 8.8), 1)
        logistics = logistics_scores.get(row["country"], 6.8)
        overall = round((0.5 * demand) + (0.3 * competition) + (0.2 * logistics), 1)
        
        opportunities.append({
            "country": row["country"],
            "demand_score": demand,
            "competition_score": competition,
            "logistics_score": logistics,
            "overall_score": overall,
            "buyer_segments": "Distributors, Private Label, Industrial",
            "order_size": "1-2 x 20ft containers",
            "tip": "Start with pilot shipment and anchor distributor.",
        })
    
    opportunities.sort(key=lambda x: x["overall_score"], reverse=True)
    
    ranking = [
        {"rank": i+1, "country": opp["country"], "score": opp["overall_score"], "industries": "Food, Retail, Industrial"}
        for i, opp in enumerate(opportunities)
    ]
    
    return {
        "opportunities": opportunities,
        "country_ranking": ranking,
        "methodology": "Demand (50%) + Competition (30%) + Logistics (20%)",
    }


def _build_certifications_section(product_context: dict, market_data: dict) -> dict:
    """Build Certifications section."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    llm_certs = market_data.get("certifications", [])
    
    if isinstance(llm_certs, list) and len(llm_certs) >= 2:
        certifications = [
            {
                "name": c.get("name", "Standard"),
                "markets": c.get("markets", "Global"),
                "reason": c.get("reason", "Compliance"),
            }
            for c in llm_certs[:6]
        ]
    else:
        certifications = [
            {"name": "ISO 9001", "markets": "Global", "reason": "Quality management"},
            {"name": "FDA Registration", "markets": "USA", "reason": "US import clearance"},
            {"name": "CE Marking", "markets": "EU", "reason": "EU market access"},
            {"name": "FSSAI", "markets": "India", "reason": "Food safety compliance"},
            {"name": "BIS", "markets": "India Export", "reason": "Indian standards"},
        ]
    
    barriers = market_data.get("barriers", f"{product_name} exporters face quality and documentation challenges.")
    govt_support = market_data.get("govt_support", "Export promotion schemes, ECGC insurance available.")
    readiness = market_data.get("readiness", "Production capacity, certifications, packaging needed.")
    
    return {
        "certifications": certifications,
        "barriers": barriers,
        "govt_support": govt_support,
        "export_readiness": readiness,
    }


async def _generate_export_readiness_section(product_context: dict, session_id: str) -> dict:
    """Generate Export Readiness section with LLM with retry logic."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    known_hs_code = product_context.get("hs_code", "") if isinstance(product_context, dict) else ""
    known_description = product_context.get("description", "") if isinstance(product_context, dict) else ""
    
    # Retry logic - try up to 2 times
    max_retries = 2
    last_error = None
    
    for attempt in range(max_retries):
        try:
            logger.info(f"Export readiness LLM call attempt {attempt + 1} for {product_name}")
            # Use shorter session ID to avoid potential issues
            short_session = session_id[-12:] if len(session_id) > 12 else session_id
            llm_data = await _get_export_readiness(product_name, known_hs_code, known_description, f"er-{short_session}-{attempt}")
            
            # Validate LLM data - must have at least certifications
            llm_certs = llm_data.get("certifications_required", [])
            if not isinstance(llm_certs, list) or len(llm_certs) < 3:
                logger.warning(f"LLM returned insufficient certifications ({len(llm_certs) if isinstance(llm_certs, list) else 0}), retrying...")
                if attempt < max_retries - 1:
                    await asyncio.sleep(2)  # Brief delay before retry
                    continue
            
            # Process certifications required
            certifications_required = [
                {
                    "certification": c.get("certification", "Required Certification"),
                    "applicable_market": c.get("applicable_market", "Global"),
                    "purpose": c.get("purpose", "Compliance requirement"),
                    "how_to_obtain": c.get("how_to_obtain", "Contact certification body")
                }
                for c in llm_certs[:10]
            ] if isinstance(llm_certs, list) and len(llm_certs) >= 3 else _default_certifications(product_name)
            
            # Process compliance requirements
            llm_compliance = llm_data.get("compliance_requirements", [])
            compliance_requirements = [
                {
                    "market": cr.get("market", "International"),
                    "regulation": cr.get("regulation", "Trade Regulation"),
                    "description": cr.get("description", "Compliance requirement")
                }
                for cr in llm_compliance[:10]
            ] if isinstance(llm_compliance, list) and len(llm_compliance) >= 3 else _default_compliance(product_name)
            
            # Process export documentation
            llm_docs = llm_data.get("export_documentation", [])
            export_documentation = [
                {
                    "document": d.get("document", "Export Document"),
                    "purpose": d.get("purpose", "Required for export")
                }
                for d in llm_docs[:12]
            ] if isinstance(llm_docs, list) and len(llm_docs) >= 3 else _default_documentation(product_name)
            
            # Process testing & quality standards
            llm_tests = llm_data.get("testing_quality_standards", [])
            testing_quality_standards = [
                {
                    "test": t.get("test", "Quality Test"),
                    "region": t.get("region", "Global"),
                    "purpose": t.get("purpose", "Quality assurance")
                }
                for t in llm_tests[:10]
            ] if isinstance(llm_tests, list) and len(llm_tests) >= 3 else _default_testing(product_name)
            
            # Process export readiness checklist
            llm_checklist = llm_data.get("export_readiness_checklist", [])
            export_readiness_checklist = [
                {
                    "item": ch.get("item", "Checklist Item"),
                    "category": ch.get("category", "General"),
                    "details": ch.get("details", "Complete this before exporting")
                }
                for ch in llm_checklist[:15]
            ] if isinstance(llm_checklist, list) and len(llm_checklist) >= 3 else _default_checklist(product_name)
            
            logger.info(f"Export readiness LLM call successful for {product_name}: certs={len(certifications_required)}, compliance={len(compliance_requirements)}")
            
            return {
                "certifications_required": certifications_required,
                "compliance_requirements": compliance_requirements,
                "export_documentation": export_documentation,
                "testing_quality_standards": testing_quality_standards,
                "export_readiness_checklist": export_readiness_checklist
            }
            
        except Exception as e:
            last_error = e
            logger.warning(f"Export readiness LLM call attempt {attempt + 1} failed: {str(e)[:200]}")
            if attempt < max_retries - 1:
                await asyncio.sleep(2)
                continue
    
    # All retries failed - use defaults
    logger.error(f"Export readiness LLM call failed after {max_retries} attempts. Using defaults. Last error: {str(last_error)[:200]}")
    return {
        "certifications_required": _default_certifications(product_name),
        "compliance_requirements": _default_compliance(product_name),
        "export_documentation": _default_documentation(product_name),
        "testing_quality_standards": _default_testing(product_name),
        "export_readiness_checklist": _default_checklist(product_name)
    }


def _default_certifications(product_name: str) -> list:
    """Default certifications if LLM fails."""
    return [
        {"certification": "FSSAI License", "applicable_market": "India (Export)", "purpose": "Food safety compliance for export from India", "how_to_obtain": "Apply via fssai.gov.in"},
        {"certification": "ISO 22000", "applicable_market": "Global", "purpose": "Food safety management system", "how_to_obtain": "Third-party certification body"},
        {"certification": "HACCP", "applicable_market": "Global", "purpose": "Hazard analysis and critical control points", "how_to_obtain": "Accredited certification body"},
        {"certification": "Organic Certification", "applicable_market": "EU, USA, Japan", "purpose": "Organic product verification", "how_to_obtain": "USDA, EU Organic, JAS accredited bodies"},
        {"certification": "Halal Certificate", "applicable_market": "Middle East, Malaysia, Indonesia", "purpose": "Religious compliance for Muslim markets", "how_to_obtain": "Halal certification bodies"},
    ]


def _default_compliance(product_name: str) -> list:
    """Default compliance requirements if LLM fails."""
    return [
        {"market": "European Union", "regulation": "EU Food Safety Regulation", "description": "Maximum residue limits (MRLs), contaminant limits, traceability requirements"},
        {"market": "United States", "regulation": "FDA FSMA", "description": "Food Safety Modernization Act - preventive controls, facility registration"},
        {"market": "Japan", "regulation": "Food Sanitation Act", "description": "Positive list system for pesticides, additive restrictions"},
        {"market": "India", "regulation": "FSSAI Standards", "description": "Quality standards, labelling requirements, licensing"},
        {"market": "GCC Countries", "regulation": "GSO Standards", "description": "Gulf standardization organization requirements, halal compliance"},
    ]


def _default_documentation(product_name: str) -> list:
    """Default export documentation if LLM fails."""
    return [
        {"document": "Commercial Invoice", "purpose": "Legal document detailing goods, prices, parties involved"},
        {"document": "Packing List", "purpose": "Detailed list of package contents, weights, dimensions"},
        {"document": "Certificate of Origin", "purpose": "Proof of country of manufacture for tariff benefits"},
        {"document": "Bill of Lading / Airway Bill", "purpose": "Transport document and title of goods"},
        {"document": "Phytosanitary Certificate", "purpose": "Plant health certification for agricultural products"},
        {"document": "Quality/Test Certificate", "purpose": "Laboratory analysis results for product specifications"},
        {"document": "Insurance Certificate", "purpose": "Proof of cargo insurance coverage"},
    ]


def _default_testing(product_name: str) -> list:
    """Default testing requirements if LLM fails."""
    return [
        {"test": "Pesticide Residue Analysis", "region": "EU, USA, Japan", "purpose": "Verify compliance with maximum residue limits"},
        {"test": "Heavy Metal Testing", "region": "Global", "purpose": "Check for lead, arsenic, cadmium, mercury contamination"},
        {"test": "Microbiological Testing", "region": "Global", "purpose": "Detect bacteria, yeast, mold contamination"},
        {"test": "Moisture Content", "region": "Global", "purpose": "Ensure proper drying and storage stability"},
        {"test": "Aflatoxin Testing", "region": "EU, USA", "purpose": "Detect mycotoxin contamination"},
    ]


def _default_checklist(product_name: str) -> list:
    """Default export readiness checklist if LLM fails."""
    return [
        {"item": "Obtain IEC (Import Export Code)", "category": "License", "details": "Register with DGFT for export license"},
        {"item": "FSSAI/Product License", "category": "License", "details": "Food safety license for product category"},
        {"item": "Required Certifications", "category": "Certification", "details": "ISO, HACCP, Organic as per buyer requirements"},
        {"item": "Quality Testing", "category": "Quality", "details": "Lab testing for pesticides, heavy metals, microbial"},
        {"item": "Export Documentation", "category": "Documentation", "details": "Commercial invoice, packing list, COO"},
        {"item": "Packaging Standards", "category": "Packaging", "details": "Export-grade packaging with proper labeling"},
        {"item": "Buyer Verification", "category": "Documentation", "details": "Letter of Credit or advance payment terms"},
        {"item": "Shipping Arrangement", "category": "Logistics", "details": "Freight forwarder, customs clearance"},
    ]


async def _generate_trade_development_section(product_context: dict, session_id: str) -> dict:
    """Generate Trade Development Resources section with LLM."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    known_hs_code = product_context.get("hs_code", "") if isinstance(product_context, dict) else ""
    known_description = product_context.get("description", "") if isinstance(product_context, dict) else ""
    
    try:
        llm_data = await _get_trade_development_resources(product_name, known_hs_code, known_description, f"{session_id}-tradedev")
        
        # Process major trade shows
        llm_shows = llm_data.get("major_trade_shows", [])
        if isinstance(llm_shows, list) and len(llm_shows) >= 3:
            major_trade_shows = [
                {
                    "name": s.get("name", f"{product_name} Expo"),
                    "location": s.get("location", "International"),
                    "website": s.get("website", "example.com"),
                    "month": s.get("month", "TBD"),
                    "relevance": s.get("relevance", f"Important for {product_name} trade")
                }
                for s in llm_shows[:10]
            ]
        else:
            major_trade_shows = _default_trade_shows(product_name)
        
        # Process government departments
        llm_depts = llm_data.get("government_departments", [])
        if isinstance(llm_depts, list) and len(llm_depts) >= 3:
            government_departments = [
                {
                    "organization": d.get("organization", "Export Dept"),
                    "country": d.get("country", "Global"),
                    "website": d.get("website", "example.gov"),
                    "role": d.get("role", "Export support")
                }
                for d in llm_depts[:10]
            ]
        else:
            government_departments = _default_govt_departments(product_name)
        
        # Process export schemes
        llm_schemes = llm_data.get("export_schemes", [])
        if isinstance(llm_schemes, list) and len(llm_schemes) >= 3:
            export_schemes = [
                {
                    "scheme": sc.get("scheme", "Export Scheme"),
                    "country": sc.get("country", "India"),
                    "website": sc.get("website", "example.gov.in"),
                    "purpose": sc.get("purpose", "Export support")
                }
                for sc in llm_schemes[:10]
            ]
        else:
            export_schemes = _default_export_schemes(product_name)
        
        # Process industry associations
        llm_assocs = llm_data.get("industry_associations", [])
        if isinstance(llm_assocs, list) and len(llm_assocs) >= 3:
            industry_associations = [
                {
                    "association": a.get("association", "Industry Association"),
                    "country": a.get("country", "Global"),
                    "website": a.get("website", "example.org"),
                    "focus": a.get("focus", f"{product_name} industry")
                }
                for a in llm_assocs[:10]
            ]
        else:
            industry_associations = _default_industry_associations(product_name)
        
        return {
            "major_trade_shows": major_trade_shows,
            "government_departments": government_departments,
            "export_schemes": export_schemes,
            "industry_associations": industry_associations
        }
    
    except Exception as e:
        logger.warning(f"Trade development LLM call failed: {str(e)[:200]}. Using defaults.")
        return {
            "major_trade_shows": _default_trade_shows(product_name),
            "government_departments": _default_govt_departments(product_name),
            "export_schemes": _default_export_schemes(product_name),
            "industry_associations": _default_industry_associations(product_name)
        }


def _default_trade_shows(product_name: str) -> list:
    """Default trade shows if LLM fails."""
    return [
        {"name": "Gulfood Dubai", "location": "Dubai, UAE", "website": "gulfood.com", "month": "February", "relevance": f"Major sourcing event for {product_name} in Middle East"},
        {"name": "SIAL Paris", "location": "Paris, France", "website": "sialparis.com", "month": "October", "relevance": "Premier European food trade fair"},
        {"name": "Anuga", "location": "Cologne, Germany", "website": "anuga.com", "month": "October (biennial)", "relevance": "World's largest food and beverage trade fair"},
        {"name": "China Import Export Fair", "location": "Guangzhou, China", "website": "cantonfair.org.cn", "month": "April & October", "relevance": "Massive multi-sector sourcing platform"},
        {"name": "FOODEX Japan", "location": "Tokyo, Japan", "website": "jma.or.jp/foodex", "month": "March", "relevance": "Premier event for Asian markets"},
    ]


def _default_govt_departments(product_name: str) -> list:
    """Default government departments if LLM fails."""
    return [
        {"organization": "DGFT (Directorate General of Foreign Trade)", "country": "India", "website": "dgft.gov.in", "role": "Export policy, licensing, IEC registration"},
        {"organization": "APEDA", "country": "India", "website": "apeda.gov.in", "role": f"Quality certification for {product_name} exports"},
        {"organization": "Export-Import Bank", "country": "India", "website": "eximbankindia.in", "role": "Export financing and buyer's credit"},
        {"organization": "International Trade Administration", "country": "USA", "website": "trade.gov", "role": "US market access and intelligence"},
        {"organization": "European Commission Trade", "country": "EU", "website": "ec.europa.eu/trade", "role": "EU market regulations and access"},
    ]


def _default_export_schemes(product_name: str) -> list:
    """Default export schemes if LLM fails."""
    return [
        {"scheme": "RoDTEP", "country": "India", "website": "icegate.gov.in", "purpose": "Refund of duties & taxes on exports (0.5-4.3% of FOB)"},
        {"scheme": "Market Access Initiative (MAI)", "country": "India", "website": "dgft.gov.in", "purpose": "Financial assistance for trade fairs & market studies"},
        {"scheme": "Export Credit Guarantee (ECGC)", "country": "India", "website": "ecgc.in", "purpose": "Insurance against buyer default and political risks"},
        {"scheme": "Interest Equalization Scheme", "country": "India", "website": "rbi.org.in", "purpose": "3-5% interest subvention on export loans"},
        {"scheme": "Trade Promotion Programs", "country": "USA", "website": "export.gov", "purpose": "Market development assistance for US imports"},
    ]


def _default_industry_associations(product_name: str) -> list:
    """Default industry associations if LLM fails."""
    return [
        {"association": "FIEO (Federation of Indian Export Organisations)", "country": "India", "website": "fieo.org", "focus": "Multi-sector export promotion"},
        {"association": "International Trade Centre (ITC)", "country": "Global (UN/WTO)", "website": "intracen.org", "focus": "SME export development"},
        {"association": "World Trade Organization", "country": "Global", "website": "wto.org", "focus": "Trade rules and dispute resolution"},
        {"association": "Chamber of Commerce", "country": "Global", "website": "iccwbo.org", "focus": "International business networking"},
        {"association": f"{product_name} Exporters Association", "country": "India", "website": "exportersindia.com", "focus": f"Sector-specific {product_name} support"},
    ]


def _build_trade_shows_section(product_context: dict, market_data: dict) -> dict:
    """Build Trade Shows section."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    llm_shows = market_data.get("trade_shows", [])
    
    if isinstance(llm_shows, list) and len(llm_shows) >= 2:
        trade_shows = [
            {
                "name": s.get("name", f"{product_name} Expo"),
                "location": s.get("location", "International"),
                "month": s.get("month", "TBD"),
            }
            for s in llm_shows[:8]
        ]
    else:
        trade_shows = [
            {"name": f"{product_name} International Expo", "location": "Dubai, UAE", "month": "February"},
            {"name": f"Global {product_name} Summit", "location": "Frankfurt, Germany", "month": "May"},
            {"name": f"{product_name} Asia Connect", "location": "Singapore", "month": "September"},
            {"name": f"Americas {product_name} Fair", "location": "Chicago, USA", "month": "October"},
            {"name": f"India {product_name} Expo", "location": "Mumbai, India", "month": "January"},
        ]
    
    # Applications
    llm_apps = market_data.get("applications", [])
    if isinstance(llm_apps, list) and len(llm_apps) >= 2:
        applications = [
            {
                "industry": a.get("industry", "General"),
                "use": a.get("use", "Various applications"),
                "buyers": a.get("buyers", "Industrial buyers"),
            }
            for a in llm_apps[:5]
        ]
    else:
        applications = [
            {"industry": "Food Processing", "use": f"{product_name} as ingredient", "buyers": "Food manufacturers"},
            {"industry": "Retail", "use": "Consumer products", "buyers": "Retail chains"},
            {"industry": "Industrial", "use": "Manufacturing inputs", "buyers": "Industrial buyers"},
        ]
    
    return {
        "trade_shows": trade_shows,
        "applications": applications,
        "altus_role": f"Altus Connect helps {product_name} exporters with market intelligence and buyer discovery.",
        "conversion_strategy": "Segmented outreach, pilot shipments, quality certifications.",
    }


async def _get_export_strategy(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call: Get Export Strategy - top markets, entry strategy, trade routes."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct: {known_description}" if known_description else ""
    
    prompt = f"""You are a global export strategy advisor.
Generate Export Strategy for "{product_name}"{hs_context}.
{desc_context}

Provide concise, actionable insights useful for exporters planning international market entry from India.
All data must be specific to "{product_name}" and its trade patterns.

Return JSON:
{{
  "top_export_markets": [
    {{"rank": 1, "country": "Country name", "opportunity_reason": "Why this is a top market for {product_name} exports from India"}},
    {{"rank": 2, "country": "Country name", "opportunity_reason": "Opportunity reason"}},
    {{"rank": 3, "country": "Country name", "opportunity_reason": "Opportunity reason"}},
    {{"rank": 4, "country": "Country name", "opportunity_reason": "Opportunity reason"}},
    {{"rank": 5, "country": "Country name", "opportunity_reason": "Opportunity reason"}}
  ],
  "market_entry_strategies": [
    {{"country": "Country 1", "why_attractive": "Why this market is attractive for {product_name}", "entry_strategy": "Recommended entry approach", "buyer_segments": "Target buyer types"}},
    {{"country": "Country 2", "why_attractive": "Attraction reason", "entry_strategy": "Entry approach", "buyer_segments": "Buyer types"}},
    {{"country": "Country 3", "why_attractive": "Attraction reason", "entry_strategy": "Entry approach", "buyer_segments": "Buyer types"}},
    {{"country": "Country 4", "why_attractive": "Attraction reason", "entry_strategy": "Entry approach", "buyer_segments": "Buyer types"}},
    {{"country": "Country 5", "why_attractive": "Attraction reason", "entry_strategy": "Entry approach", "buyer_segments": "Buyer types"}}
  ],
  "trade_routes": [
    {{"route": "India to Market 1 (e.g., JNPT to Rotterdam)", "transit_time": "Transit duration", "key_ports": "Major ports involved", "cost_level": "Low/Medium/High"}},
    {{"route": "India to Market 2", "transit_time": "Transit duration", "key_ports": "Ports", "cost_level": "Cost level"}},
    {{"route": "India to Market 3", "transit_time": "Transit duration", "key_ports": "Ports", "cost_level": "Cost level"}},
    {{"route": "India to Market 4", "transit_time": "Transit duration", "key_ports": "Ports", "cost_level": "Cost level"}},
    {{"route": "India to Market 5", "transit_time": "Transit duration", "key_ports": "Ports", "cost_level": "Cost level"}}
  ]
}}
Return valid JSON only."""
    
    return await _call_llm(session_id, prompt, max_tokens=2000)


async def _generate_export_strategy_section(product_context: dict, session_id: str) -> dict:
    """Generate Export Strategy section with LLM."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    known_hs_code = product_context.get("hs_code", "") if isinstance(product_context, dict) else ""
    known_description = product_context.get("description", "") if isinstance(product_context, dict) else ""
    
    try:
        llm_data = await _get_export_strategy(product_name, known_hs_code, known_description, f"{session_id}-exportstrat")
        
        # Process top export markets
        llm_markets = llm_data.get("top_export_markets", [])
        if isinstance(llm_markets, list) and len(llm_markets) >= 3:
            top_export_markets = [
                {
                    "rank": m.get("rank", idx + 1),
                    "country": m.get("country", "Market"),
                    "opportunity_reason": m.get("opportunity_reason", f"High demand for {product_name}")
                }
                for idx, m in enumerate(llm_markets[:10])
            ]
        else:
            top_export_markets = _default_export_markets(product_name)
        
        # Process market entry strategies
        llm_strategies = llm_data.get("market_entry_strategies", [])
        if isinstance(llm_strategies, list) and len(llm_strategies) >= 3:
            market_entry_strategies = [
                {
                    "country": s.get("country", "Market"),
                    "why_attractive": s.get("why_attractive", "Strong demand"),
                    "entry_strategy": s.get("entry_strategy", "Direct export via distributors"),
                    "buyer_segments": s.get("buyer_segments", "Industrial buyers, retailers")
                }
                for s in llm_strategies[:10]
            ]
        else:
            market_entry_strategies = _default_entry_strategies(product_name)
        
        # Process trade routes
        llm_routes = llm_data.get("trade_routes", [])
        if isinstance(llm_routes, list) and len(llm_routes) >= 3:
            trade_routes = [
                {
                    "route": r.get("route", "India to International"),
                    "transit_time": r.get("transit_time", "15-25 days"),
                    "key_ports": r.get("key_ports", "JNPT, Mundra"),
                    "cost_level": r.get("cost_level", "Medium")
                }
                for r in llm_routes[:10]
            ]
        else:
            trade_routes = _default_trade_routes(product_name)
        
        return {
            "top_export_markets": top_export_markets,
            "market_entry_strategies": market_entry_strategies,
            "trade_routes": trade_routes
        }
    
    except Exception as e:
        logger.warning(f"Export strategy LLM call failed: {str(e)[:200]}. Using defaults.")
        return {
            "top_export_markets": _default_export_markets(product_name),
            "market_entry_strategies": _default_entry_strategies(product_name),
            "trade_routes": _default_trade_routes(product_name)
        }


def _default_export_markets(product_name: str) -> list:
    """Default export markets if LLM fails."""
    return [
        {"rank": 1, "country": "United States", "opportunity_reason": f"Largest importer of {product_name}, growing health-conscious consumer base"},
        {"rank": 2, "country": "Germany", "opportunity_reason": "Gateway to EU market, high quality standards"},
        {"rank": 3, "country": "UAE", "opportunity_reason": "Re-export hub for Middle East and Africa"},
        {"rank": 4, "country": "United Kingdom", "opportunity_reason": "Strong demand, familiar trade practices"},
        {"rank": 5, "country": "Japan", "opportunity_reason": "Premium market, values quality and consistency"},
    ]


def _default_entry_strategies(product_name: str) -> list:
    """Default entry strategies if LLM fails."""
    return [
        {"country": "United States", "why_attractive": "Large consumer market, established import channels", "entry_strategy": "Partner with specialty distributors, attend trade shows", "buyer_segments": "Food processors, retailers, wholesalers"},
        {"country": "Germany", "why_attractive": "EU market access, strong logistics infrastructure", "entry_strategy": "Direct export via freight forwarders, EU certification", "buyer_segments": "Industrial buyers, organic retailers"},
        {"country": "UAE", "why_attractive": "Tax-free zone, re-export potential", "entry_strategy": "Establish trading partner in Dubai, attend Gulfood", "buyer_segments": "Trading houses, regional distributors"},
        {"country": "United Kingdom", "why_attractive": "English-speaking, familiar legal system", "entry_strategy": "Direct B2B sales, e-commerce platforms", "buyer_segments": "Supermarket chains, specialty stores"},
        {"country": "Japan", "why_attractive": "Premium pricing, quality-conscious buyers", "entry_strategy": "Work with Japanese trading companies (Sogo Shosha)", "buyer_segments": "Food manufacturers, pharmaceutical companies"},
    ]


def _default_trade_routes(product_name: str) -> list:
    """Default trade routes if LLM fails."""
    return [
        {"route": "India to USA (West Coast)", "transit_time": "25-30 days", "key_ports": "JNPT/Mundra to Los Angeles/Long Beach", "cost_level": "Medium"},
        {"route": "India to EU (North Europe)", "transit_time": "20-25 days", "key_ports": "JNPT to Rotterdam/Hamburg", "cost_level": "Medium"},
        {"route": "India to UAE", "transit_time": "5-7 days", "key_ports": "JNPT/Mundra to Jebel Ali", "cost_level": "Low"},
        {"route": "India to UK", "transit_time": "18-22 days", "key_ports": "JNPT to Felixstowe/Southampton", "cost_level": "Medium"},
        {"route": "India to Japan", "transit_time": "15-20 days", "key_ports": "Chennai/Visakhapatnam to Yokohama/Kobe", "cost_level": "Medium"},
    ]


@api_router.get("/reports", response_model=List[ReportSummary])
async def list_reports(current_user: UserResponse = Depends(get_current_user)):
    reports = await db.reports.find(
        {"user_id": current_user.id},
        {"_id": 0, "id": 1, "product_name": 1, "created_at": 1},
    ).sort("created_at", -1).to_list(200)
    return reports


async def _generate_buyer_discovery_section(product_context: dict, session_id: str) -> dict:
    """Generate Buyer Discovery section with LLM."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    known_hs_code = product_context.get("hs_code", "") if isinstance(product_context, dict) else ""
    known_description = product_context.get("description", "") if isinstance(product_context, dict) else ""
    
    try:
        llm_data = await _get_buyer_discovery(product_name, known_hs_code, known_description, f"{session_id}-buyers")
        
        return {
            "target_industries": llm_data.get("target_industries", []),
            "top_importing_countries": llm_data.get("top_importing_countries", []),
            "sample_buyers": llm_data.get("sample_buyers", []),
            "distributors_importers": llm_data.get("distributors_importers", []),
            "trade_data_intelligence": llm_data.get("trade_data_intelligence", []),
        }
    
    except Exception as e:
        logger.warning(f"Buyer discovery LLM call failed: {str(e)[:200]}. Using defaults.")
        return _default_buyer_discovery(product_name)


def _default_buyer_discovery(product_name: str) -> dict:
    """Default buyer discovery if LLM fails."""
    return {
        "target_industries": [
            {"industry": "Food & Beverage Processing", "product_use": f"{product_name} used as ingredient in food products"},
            {"industry": "Pharmaceutical", "product_use": f"Medicinal applications of {product_name}"},
            {"industry": "Nutraceuticals", "product_use": f"{product_name} in dietary supplements"},
            {"industry": "Cosmetics", "product_use": f"{product_name} in personal care products"},
            {"industry": "Retail", "product_use": "Direct consumer products"},
        ],
        "top_importing_countries": [
            {"country": "United States", "import_volume": "150,000 MT", "key_industry": "Food Processing"},
            {"country": "Germany", "import_volume": "85,000 MT", "key_industry": "Industrial"},
            {"country": "United Kingdom", "import_volume": "65,000 MT", "key_industry": "Retail"},
            {"country": "Japan", "import_volume": "55,000 MT", "key_industry": "Pharmaceutical"},
            {"country": "UAE", "import_volume": "45,000 MT", "key_industry": "Re-export"},
        ],
        "sample_buyers": [
            {"company": "Sample Company 1", "country": "USA", "industry": "Food Processing", "website": "example.com", "contact_person": "Procurement Manager", "designation": "Procurement"},
        ],
        "distributors_importers": [
            {"company": "Sample Distributor 1", "country": "USA", "website": "distributor.com", "description": f"Specializes in {product_name} distribution"},
        ],
        "trade_data_intelligence": [
            {"company": "Sample Importer 1", "country": "USA", "website": "importer.com", "import_volume": "Est. 10,000 MT/year", "notes": "Regular importer", "contact_person": "Buyer"},
        ],
    }


async def _get_altus_connect_help(product_name: str, known_hs_code: str, known_description: str, session_id: str) -> dict:
    """LLM Call: Generate How Altus Connect Can Help section - product-specific export marketing report."""
    hs_context = f" (HS Code: {known_hs_code})" if known_hs_code else ""
    desc_context = f"\nProduct Description: {known_description}" if known_description else ""
    
    prompt = f"""You are a global trade intelligence analyst specializing in export marketing and buyer discovery.

Product: {product_name}
HS Code: {known_hs_code if known_hs_code else "Determine appropriate code"}
{desc_context}

Your task is to generate a product-specific export marketing report explaining how Altus Connect will help exporters of this product find international buyers.

CRITICAL RULES:
- All industries, markets, buyer companies, and examples must be specific to "{product_name}".
- Do NOT give generic industries or companies.
- Do NOT include any Indian companies. All companies must be from international markets (USA, EU, UK, UAE, Japan, etc.)
- All content must be CONCISE - use bullet points and short sentences, NOT paragraphs.
- Ensure the report reads like a professional export intelligence document.

Return JSON with the following structure:
{{
  "how_altus_helps": "2-3 concise sentences explaining how Altus Connect helps {product_name} exporters reach international buyers.",
  "buyer_generation_process": {{
    "global_buyer_reach": "• Your {product_name} promoted to importers, distributors, wholesalers globally\\n• Access to trade databases and buyer networks\\n• Targeted outreach to active sourcing companies",
    "buyer_discovery": "• Identify companies actively importing {product_name}\\n• Direct introductions to procurement teams\\n• Generate genuine inquiries from qualified buyers",
    "market_intelligence": "• Global demand insights for {product_name}\\n• Key importing countries and volumes\\n• Pricing benchmarks and competitor analysis",
    "export_marketing_support": "• Structured buyer outreach campaigns\\n• Product profile creation and promotion\\n• Trade database visibility"
  }},
  "industry_mapping": [
    {{"industry": "Industry 1 that uses {product_name}", "usage": "Brief one-line usage"}},
    {{"industry": "Industry 2", "usage": "Brief usage"}},
    {{"industry": "Industry 3", "usage": "Brief usage"}},
    {{"industry": "Industry 4", "usage": "Brief usage"}},
    {{"industry": "Industry 5", "usage": "Brief usage"}},
    {{"industry": "Industry 6", "usage": "Brief usage"}},
    {{"industry": "Industry 7", "usage": "Brief usage"}}
  ],
  "top_importing_countries": [
    "Country 1 (NOT India)", "Country 2", "Country 3", "Country 4", "Country 5",
    "Country 6", "Country 7", "Country 8", "Country 9", "Country 10"
  ],
  "real_buyer_companies": [
    {{"company": "Real Company 1 (NOT from India)", "country": "USA/EU/UK/etc", "industry": "Industry sector", "type": "Importer/Distributor/Manufacturer/Trader", "website": "company.com"}},
    {{"company": "Real Company 2", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 3", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 4", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 5", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 6", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 7", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 8", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 9", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}},
    {{"company": "Real Company 10", "country": "Country", "industry": "Industry", "type": "Type", "website": "website.com"}}
  ],
  "procurement_decision_makers": [
    {{"role": "Procurement Manager", "description": "Manages supplier sourcing and purchasing decisions"}},
    {{"role": "Strategic Sourcing Manager", "description": "Handles supplier evaluation and contract negotiations"}},
    {{"role": "Raw Materials Buyer", "description": "Day-to-day purchasing of {product_name} and related materials"}},
    {{"role": "Category Manager", "description": "Oversees specific product category procurement strategy"}},
    {{"role": "Supply Chain Director", "description": "Strategic decisions on supplier partnerships"}}
  ],
  "export_marketing_outreach": {{
    "direct_buyer_outreach": "• Personalized emails to procurement teams\\n• Company profile and product introduction\\n• Follow-up sequences for lead conversion",
    "distributor_partnerships": "• Connect with regional distributors\\n• Partnership opportunity introductions\\n• Long-term channel development",
    "trade_network_promotion": "• B2B platform visibility\\n• Industry database listings\\n• Trade show connections",
    "supplier_introduction": "• Structured introduction to decision-makers\\n• Company capability presentation\\n• Sample and trial facilitation"
  }},
  "exporter_outcomes": [
    "Reach thousands of qualified buyers actively seeking {product_name}",
    "Generate genuine export inquiries and sales leads",
    "Build lasting partnerships with international distributors",
    "Expand your global market presence and revenue"
  ]
}}

REMINDER: NO INDIAN COMPANIES. Keep content CONCISE with bullet points.
Return valid JSON only. All data must be specific to {product_name}."""
    
    return await _call_llm(session_id, prompt, max_tokens=4000)


async def _generate_altus_connect_help_section(product_context: dict, session_id: str) -> dict:
    """Generate How Altus Connect Can Help section with LLM."""
    product_name = product_context["name"] if isinstance(product_context, dict) else product_context
    known_hs_code = product_context.get("hs_code", "") if isinstance(product_context, dict) else ""
    known_description = product_context.get("description", "") if isinstance(product_context, dict) else ""
    
    try:
        llm_data = await _get_altus_connect_help(product_name, known_hs_code, known_description, f"{session_id}-altus-help")
        
        return {
            "how_altus_helps": llm_data.get("how_altus_helps", f"Altus Connect helps exporters of {product_name} reach international buyers through targeted export marketing and buyer discovery."),
            "buyer_generation_process": llm_data.get("buyer_generation_process", {}),
            "industry_mapping": llm_data.get("industry_mapping", []),
            "top_importing_countries": llm_data.get("top_importing_countries", []),
            "real_buyer_companies": llm_data.get("real_buyer_companies", []),
            "procurement_decision_makers": llm_data.get("procurement_decision_makers", []),
            "export_marketing_outreach": llm_data.get("export_marketing_outreach", {}),
            "exporter_outcomes": llm_data.get("exporter_outcomes", []),
        }
    
    except Exception as e:
        logger.warning(f"Altus Connect Help LLM call failed: {str(e)[:200]}. Using defaults.")
        return _default_altus_connect_help(product_name)


def _default_altus_connect_help(product_name: str) -> dict:
    """Default Altus Connect Help if LLM fails."""
    return {
        "how_altus_helps": f"Altus Connect helps exporters of {product_name} reach international buyers through targeted export marketing, buyer discovery, and market intelligence services.",
        "buyer_generation_process": {
            "global_buyer_reach": f"Altus Connect puts your {product_name} in front of thousands of importers, distributors, wholesalers, and sourcing companies worldwide who actively procure this product category.",
            "buyer_discovery": f"We identify and reach out to companies that regularly import {product_name}, helping generate genuine interest, leads, and inquiries from international buyers looking for reliable suppliers.",
            "market_intelligence": f"Get insights on global demand for {product_name}, key importing countries, pricing benchmarks, competitor activity, and emerging opportunities in international markets.",
            "export_marketing_support": f"Your company and {product_name} are promoted to targeted buyers through structured outreach, global trade databases, and buyer discovery systems designed to create export opportunities.",
        },
        "industry_mapping": [
            {"industry": "Food & Beverage", "usage": f"{product_name} used as ingredient in food products"},
            {"industry": "Pharmaceutical", "usage": f"Medicinal and health applications of {product_name}"},
            {"industry": "Nutraceuticals", "usage": f"{product_name} in dietary supplements"},
            {"industry": "Cosmetics & Personal Care", "usage": f"{product_name} in beauty and skincare products"},
            {"industry": "Industrial Manufacturing", "usage": f"Industrial applications of {product_name}"},
        ],
        "top_importing_countries": ["United States", "Germany", "United Kingdom", "Japan", "UAE", "Netherlands", "France", "Canada", "Australia", "Singapore"],
        "real_buyer_companies": [
            {"company": "Sample Importer Co.", "country": "USA", "industry": "Food Processing", "type": "Importer", "website": "example.com"},
        ],
        "procurement_decision_makers": [
            {"role": "Procurement Manager", "description": f"Responsible for sourcing {product_name} for company operations"},
            {"role": "Strategic Sourcing Manager", "description": "Manages supplier relationships and contract negotiations"},
            {"role": "Raw Materials Buyer", "description": "Handles day-to-day purchasing of raw materials"},
            {"role": "Category Manager", "description": "Oversees specific product category procurement"},
            {"role": "Supply Chain Director", "description": "Strategic decisions on supplier selection and partnerships"},
        ],
        "export_marketing_outreach": {
            "direct_buyer_outreach": f"Direct outreach to qualified buyers and importers of {product_name} in target markets",
            "distributor_partnerships": "Building partnerships with international distributors and trading companies",
            "trade_network_promotion": "Promotion through global trade networks, B2B platforms, and industry databases",
            "supplier_introduction": "Structured supplier introduction campaigns to decision-makers at target companies",
        },
        "exporter_outcomes": [
            f"Reach thousands of global buyers actively seeking {product_name}",
            "Generate qualified export leads and inquiries",
            "Build long-term international partnerships",
            "Expand global sales and market presence",
        ],
    }


@api_router.get("/reports/{report_id}", response_model=ReportResponse)
async def get_report_by_id(report_id: str, current_user: UserResponse = Depends(get_current_user)):
    report = await db.reports.find_one({"id": report_id, "user_id": current_user.id}, {"_id": 0})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return ReportResponse(**report)


@api_router.post("/leads", response_model=LeadCaptureResponse)
async def capture_lead(payload: LeadCaptureRequest):
    lead_doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name,
        "designation": payload.designation,
        "email": str(payload.email),
        "phone": payload.phone,
        "company_name": payload.company_name,
        "website": payload.website,
        "message": payload.message,
        "product_name": payload.product_name,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.leads.insert_one(lead_doc.copy())
    
    # Send email notification
    try:
        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
            <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h1 style="color: #1e40af; border-bottom: 2px solid #1e40af; padding-bottom: 10px;">New Export Inquiry - Altus Connect</h1>
                
                <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                    <tr style="background-color: #f8fafc;">
                        <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold; width: 35%;">Name</td>
                        <td style="padding: 12px; border: 1px solid #e2e8f0;">{payload.name}</td>
                    </tr>
                    <tr>
                        <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold;">Email</td>
                        <td style="padding: 12px; border: 1px solid #e2e8f0;"><a href="mailto:{payload.email}">{payload.email}</a></td>
                    </tr>
                    <tr style="background-color: #f8fafc;">
                        <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold;">Phone</td>
                        <td style="padding: 12px; border: 1px solid #e2e8f0;">{payload.phone}</td>
                    </tr>
                    <tr>
                        <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold;">Company</td>
                        <td style="padding: 12px; border: 1px solid #e2e8f0;">{payload.company_name or 'Not provided'}</td>
                    </tr>
                    <tr style="background-color: #f8fafc;">
                        <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold;">Product Interest</td>
                        <td style="padding: 12px; border: 1px solid #e2e8f0; color: #1e40af; font-weight: bold;">{payload.product_name or 'Not specified'}</td>
                    </tr>
                </table>
                
                <div style="margin-top: 20px; padding: 15px; background-color: #eff6ff; border-left: 4px solid #1e40af; border-radius: 4px;">
                    <h3 style="margin: 0 0 10px 0; color: #1e40af;">Message</h3>
                    <p style="margin: 0; color: #334155;">{payload.message or 'No message provided'}</p>
                </div>
                
                <p style="margin-top: 25px; font-size: 12px; color: #64748b; text-align: center;">
                    This lead was submitted via Altus Connect Export Intelligence Platform<br>
                    Submitted at: {lead_doc['created_at']}
                </p>
            </div>
        </body>
        </html>
        """
        
        params = {
            "from": "Altus Connect <onboarding@resend.dev>",
            "to": [LEAD_NOTIFICATION_EMAIL],
            "subject": f"New Export Inquiry: {payload.name} - {payload.product_name or 'General'}",
            "html": html_content
        }
        
        # Send email in background thread to keep API responsive
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Lead notification email sent to {LEAD_NOTIFICATION_EMAIL}")
        
    except Exception as e:
        # Log error but don't fail the request - lead is already saved
        logger.error(f"Failed to send lead notification email: {str(e)}")
    
    return LeadCaptureResponse(
        id=lead_doc["id"],
        status="received",
        message="Thank you. Altus Connect team will contact you soon.",
    )


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)

    doc = status_obj.model_dump()
    doc["timestamp"] = doc["timestamp"].isoformat()

    await db.status_checks.insert_one(doc)
    return status_obj


# ==================== PURCHASE MANAGERS DATABASE ====================

# Pydantic models for Purchase Managers
class PurchaseManagerUploadChunk(BaseModel):
    chunk_index: int
    total_chunks: int
    file_name: str
    chunk_data: str  # Base64 encoded chunk

class PurchaseManagerFilter(BaseModel):
    product_name: str
    industries: Optional[List[str]] = None
    countries: Optional[List[str]] = None
    seniority: Optional[List[str]] = None
    keywords: Optional[str] = None
    page: int = 1
    page_size: int = 50

class PurchaseManagerSummary(BaseModel):
    industry: str
    country: str
    company_count: int
    decision_maker_count: int

class PurchaseManagerLead(BaseModel):
    first_name: str
    last_name: str
    title: str
    company: str
    email: str
    seniority: str
    industry: str
    country: str
    city: str
    linkedin_url: Optional[str] = None
    website: Optional[str] = None
    employees: Optional[str] = None
    annual_revenue: Optional[str] = None


@api_router.post("/purchase-managers/import-from-path")
async def import_from_file_path(file_path: str, append: bool = False):
    """Import purchase managers from a file path on the server."""
    try:
        import csv
        from pathlib import Path
        
        path = Path(file_path)
        if not path.exists():
            raise HTTPException(status_code=404, detail=f"File not found: {file_path}")
        
        # Clear existing data only if not appending
        if not append:
            await db.purchase_managers.delete_many({})
        
        # Read and process CSV
        batch_size = 1000
        batch = []
        total_processed = 0
        
        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            reader = csv.DictReader(f)
            
            for row in reader:
                doc = {
                    "first_name": row.get("First Name", "").strip(),
                    "last_name": row.get("Last Name", "").strip(),
                    "title": row.get("Title", "").strip(),
                    "company": row.get("Company", "").strip(),
                    "company_name_emails": row.get("Company Name for Emails", "").strip(),
                    "email": row.get("Email", "").strip(),
                    "email_status": row.get("Email Status", "").strip(),
                    "seniority": row.get("Seniority", "").strip(),
                    "departments": row.get("Departments", "").strip(),
                    "phone": row.get("First Phone", "") or row.get("Mobile Phone", "") or row.get("Work Direct Phone", ""),
                    "employees": row.get("# Employees", "").strip(),
                    "industry": row.get("Industry", "").strip(),
                    "keywords": row.get("Keywords", "").strip().lower(),
                    "linkedin_url": row.get("Person Linkedin Url", "").strip(),
                    "website": row.get("Website", "").strip(),
                    "company_linkedin_url": row.get("Company Linkedin Url", "").strip(),
                    "city": row.get("City", "") or row.get("Company City", ""),
                    "state": row.get("State", "") or row.get("Company State", ""),
                    "country": row.get("Country", "") or row.get("Company Country", ""),
                    "company_address": row.get("Company Address", "").strip(),
                    "seo_description": row.get("SEO Description", "").strip(),
                    "technologies": row.get("Technologies", "").strip(),
                    "annual_revenue": row.get("Annual Revenue", "").strip(),
                    "total_funding": row.get("Total Funding", "").strip(),
                }
                
                if doc["first_name"] and doc["company"] and doc["industry"]:
                    batch.append(doc)
                
                if len(batch) >= batch_size:
                    await db.purchase_managers.insert_many(batch)
                    total_processed += len(batch)
                    logger.info(f"Processed {total_processed} records...")
                    batch = []
        
        if batch:
            await db.purchase_managers.insert_many(batch)
            total_processed += len(batch)
        
        # Create indexes
        await db.purchase_managers.create_index("industry")
        await db.purchase_managers.create_index("country")
        await db.purchase_managers.create_index("seniority")
        await db.purchase_managers.create_index([("keywords", "text")])
        
        logger.info(f"Import complete. Total records: {total_processed}")
        
        return {
            "status": "completed",
            "total_records": total_processed,
            "message": f"Successfully imported {total_processed} purchase managers"
        }
        
    except Exception as e:
        logger.error(f"Error importing from path: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Import error: {str(e)}")


@api_router.post("/purchase-managers/upload-chunk")
async def upload_purchase_manager_chunk(chunk: PurchaseManagerUploadChunk):
    """Upload a chunk of the purchase managers CSV file."""
    try:
        import base64
        
        # Store chunk in a temporary collection
        chunk_doc = {
            "file_name": chunk.file_name,
            "chunk_index": chunk.chunk_index,
            "total_chunks": chunk.total_chunks,
            "chunk_data": chunk.chunk_data,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.purchase_manager_chunks.update_one(
            {"file_name": chunk.file_name, "chunk_index": chunk.chunk_index},
            {"$set": chunk_doc},
            upsert=True
        )
        
        # Check if all chunks are uploaded
        uploaded_count = await db.purchase_manager_chunks.count_documents({"file_name": chunk.file_name})
        
        if uploaded_count == chunk.total_chunks:
            # All chunks received - process the file
            logger.info(f"All {chunk.total_chunks} chunks received. Processing file...")
            # Trigger background processing
            return {"status": "processing", "message": "All chunks received. Processing file..."}
        
        return {
            "status": "uploading", 
            "chunks_received": uploaded_count,
            "total_chunks": chunk.total_chunks,
            "progress": round((uploaded_count / chunk.total_chunks) * 100, 1)
        }
        
    except Exception as e:
        logger.error(f"Error uploading chunk: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Upload error: {str(e)}")


@api_router.post("/purchase-managers/process-file")
async def process_purchase_manager_file(background_tasks: BackgroundTasks, file_name: str = "purchase_managers.csv"):
    """Process the uploaded chunks and import into database."""
    try:
        import base64
        import csv
        import io
        
        # Get all chunks for the file
        chunks = await db.purchase_manager_chunks.find(
            {"file_name": file_name}
        ).sort("chunk_index", 1).to_list(10000)
        
        if not chunks:
            raise HTTPException(status_code=404, detail="No chunks found for this file")
        
        # Combine chunks
        combined_data = b""
        for chunk in chunks:
            chunk_bytes = base64.b64decode(chunk["chunk_data"])
            combined_data += chunk_bytes
        
        # Parse CSV
        csv_text = combined_data.decode('utf-8', errors='ignore')
        reader = csv.DictReader(io.StringIO(csv_text))
        
        # Process in batches
        batch_size = 1000
        batch = []
        total_processed = 0
        
        # Clear existing data first
        await db.purchase_managers.delete_many({})
        
        for row in reader:
            # Map CSV columns to document
            doc = {
                "first_name": row.get("First Name", "").strip(),
                "last_name": row.get("Last Name", "").strip(),
                "title": row.get("Title", "").strip(),
                "company": row.get("Company", "").strip(),
                "company_name_emails": row.get("Company Name for Emails", "").strip(),
                "email": row.get("Email", "").strip(),
                "email_status": row.get("Email Status", "").strip(),
                "seniority": row.get("Seniority", "").strip(),
                "departments": row.get("Departments", "").strip(),
                "phone": row.get("First Phone", "") or row.get("Mobile Phone", "") or row.get("Work Direct Phone", ""),
                "employees": row.get("# Employees", "").strip(),
                "industry": row.get("Industry", "").strip(),
                "keywords": row.get("Keywords", "").strip().lower(),
                "linkedin_url": row.get("Person Linkedin Url", "").strip(),
                "website": row.get("Website", "").strip(),
                "company_linkedin_url": row.get("Company Linkedin Url", "").strip(),
                "city": row.get("City", "") or row.get("Company City", ""),
                "state": row.get("State", "") or row.get("Company State", ""),
                "country": row.get("Country", "") or row.get("Company Country", ""),
                "company_address": row.get("Company Address", "").strip(),
                "seo_description": row.get("SEO Description", "").strip(),
                "technologies": row.get("Technologies", "").strip(),
                "annual_revenue": row.get("Annual Revenue", "").strip(),
                "total_funding": row.get("Total Funding", "").strip(),
            }
            
            # Only add if has essential fields
            if doc["first_name"] and doc["company"] and doc["industry"]:
                batch.append(doc)
            
            if len(batch) >= batch_size:
                await db.purchase_managers.insert_many(batch)
                total_processed += len(batch)
                logger.info(f"Processed {total_processed} records...")
                batch = []
        
        # Insert remaining
        if batch:
            await db.purchase_managers.insert_many(batch)
            total_processed += len(batch)
        
        # Create indexes
        await db.purchase_managers.create_index("industry")
        await db.purchase_managers.create_index("country")
        await db.purchase_managers.create_index("seniority")
        await db.purchase_managers.create_index([("keywords", "text")])
        
        # Clean up chunks
        await db.purchase_manager_chunks.delete_many({"file_name": file_name})
        
        logger.info(f"Import complete. Total records: {total_processed}")
        
        return {
            "status": "completed",
            "total_records": total_processed,
            "message": f"Successfully imported {total_processed} purchase managers"
        }
        
    except Exception as e:
        logger.error(f"Error processing file: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@api_router.get("/purchase-managers/status")
async def get_purchase_managers_status():
    """Get the status of the purchase managers database."""
    try:
        total_count = await db.purchase_managers.count_documents({})
        
        # Get unique industries
        industries = await db.purchase_managers.distinct("industry")
        industries = [i for i in industries if i]  # Filter empty
        
        # Get unique countries
        countries = await db.purchase_managers.distinct("country")
        countries = [c for c in countries if c]
        
        return {
            "total_records": total_count,
            "unique_industries": len(industries),
            "unique_countries": len(countries),
            "industries": sorted(industries)[:50],  # Top 50
            "countries": sorted(countries)
        }
    except Exception as e:
        return {"total_records": 0, "unique_industries": 0, "unique_countries": 0}


@api_router.post("/purchase-managers/map-industries")
async def map_product_to_industries(product_name: str, session_id: str = "pm-mapping"):
    """Use AI to map a product to relevant industries from the actual database."""
    try:
        # First, get the actual list of industries from the database
        available_industries = await db.purchase_managers.distinct("industry")
        
        # Sort and clean the list
        available_industries = sorted([ind for ind in available_industries if ind and ind.strip()])
        
        # Create a formatted list for the prompt
        industries_list = "\n".join([f"- {ind}" for ind in available_industries])
        
        prompt = f"""You are an expert in global trade and procurement.
Given the product "{product_name}", select the most relevant industries from the list below that would need to purchase this product.

AVAILABLE INDUSTRIES (choose ONLY from this list):
{industries_list}

Return JSON with:
{{
  "relevant_industries": [
    {{"industry": "Exact Industry Name from list", "relevance": "High/Medium/Low", "use_case": "How this industry uses {product_name}"}}
  ],
  "keywords": ["{product_name.lower()}", "other", "related", "keywords"],
  "buyer_titles": ["Purchase Manager", "Procurement Head", "Sourcing Manager"]
}}

CRITICAL: Use EXACT industry names from the list above. Do not create new industry names.
Include 5-8 relevant industries ranked by relevance (High/Medium/Low).
Focus on B2B buyers who would import this product.
Return valid JSON only."""

        result = await _call_llm(session_id, prompt, max_tokens=1200, timeout=60)
        return result
    except Exception as e:
        logger.error(f"Industry mapping error: {str(e)}")
        # Return default mapping with common industries from DB
        return {
            "relevant_industries": [
                {"industry": "food & beverages", "relevance": "High", "use_case": f"Processing and manufacturing using {product_name}"},
                {"industry": "retail", "relevance": "High", "use_case": f"Reselling {product_name} to consumers"},
                {"industry": "import & export", "relevance": "High", "use_case": f"Trading {product_name} internationally"},
                {"industry": "wholesale", "relevance": "Medium", "use_case": f"Distributing {product_name} to retailers"},
                {"industry": "restaurants", "relevance": "Medium", "use_case": f"Using {product_name} in food service"},
            ],
            "keywords": [product_name.lower()],
            "buyer_titles": ["Purchase Manager", "Procurement Head", "Buyer"]
        }


@api_router.post("/purchase-managers/search")
async def search_purchase_managers(filters: PurchaseManagerFilter):
    """Search purchase managers with filters and pagination."""
    try:
        # Build query with case-insensitive matching
        and_conditions = []
        
        if filters.industries:
            # Case-insensitive industry matching using regex
            industry_or = [{"industry": {"$regex": f"^{industry}$", "$options": "i"}} for industry in filters.industries]
            and_conditions.append({"$or": industry_or})
        
        if filters.countries:
            # Case-insensitive country matching using regex
            country_or = [{"country": {"$regex": f"^{country}$", "$options": "i"}} for country in filters.countries]
            and_conditions.append({"$or": country_or})
        
        if filters.seniority:
            and_conditions.append({"seniority": {"$in": filters.seniority}})
        
        if filters.keywords:
            # Search in keywords and seo_description
            keyword_or = [
                {"keywords": {"$regex": filters.keywords.lower(), "$options": "i"}},
                {"seo_description": {"$regex": filters.keywords, "$options": "i"}},
                {"industry": {"$regex": filters.keywords, "$options": "i"}},
            ]
            and_conditions.append({"$or": keyword_or})
        
        # Combine all conditions
        query = {"$and": and_conditions} if and_conditions else {}
        
        # Get total count
        total_count = await db.purchase_managers.count_documents(query)
        
        # Calculate pagination
        skip = (filters.page - 1) * filters.page_size
        total_pages = math.ceil(total_count / filters.page_size) if total_count > 0 else 0
        
        # Get results
        cursor = db.purchase_managers.find(query, {"_id": 0}).skip(skip).limit(filters.page_size)
        results = await cursor.to_list(filters.page_size)
        
        return {
            "total_count": total_count,
            "page": filters.page,
            "page_size": filters.page_size,
            "total_pages": total_pages,
            "results": results
        }
        
    except Exception as e:
        logger.error(f"Search error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Search error: {str(e)}")


@api_router.post("/purchase-managers/summary")
async def get_purchase_managers_summary(filters: PurchaseManagerFilter):
    """Get summary statistics for purchase managers matching filters."""
    try:
        # Build base query with case-insensitive matching
        and_conditions = []
        
        if filters.industries:
            # Case-insensitive industry matching using regex
            industry_or = [{"industry": {"$regex": f"^{industry}$", "$options": "i"}} for industry in filters.industries]
            and_conditions.append({"$or": industry_or})
        
        if filters.countries:
            # Case-insensitive country matching using regex
            country_or = [{"country": {"$regex": f"^{country}$", "$options": "i"}} for country in filters.countries]
            and_conditions.append({"$or": country_or})
        
        if filters.keywords:
            keyword_or = [
                {"keywords": {"$regex": filters.keywords.lower(), "$options": "i"}},
                {"seo_description": {"$regex": filters.keywords, "$options": "i"}},
                {"industry": {"$regex": filters.keywords, "$options": "i"}},
            ]
            and_conditions.append({"$or": keyword_or})
        
        # Combine all conditions
        match_query = {"$and": and_conditions} if and_conditions else {}
        
        # Aggregation pipeline for summary by industry and country
        pipeline = [
            {"$match": match_query},
            {
                "$group": {
                    "_id": {"industry": "$industry", "country": "$country"},
                    "company_count": {"$addToSet": "$company"},
                    "decision_maker_count": {"$sum": 1}
                }
            },
            {
                "$project": {
                    "_id": 0,
                    "industry": "$_id.industry",
                    "country": "$_id.country",
                    "company_count": {"$size": "$company_count"},
                    "decision_maker_count": 1
                }
            },
            {"$sort": {"decision_maker_count": -1}},
            {"$limit": 100}
        ]
        
        results = await db.purchase_managers.aggregate(pipeline).to_list(100)
        
        # Get totals
        total_leads = sum(r["decision_maker_count"] for r in results)
        total_companies = sum(r["company_count"] for r in results)
        
        return {
            "summary": results,
            "total_leads": total_leads,
            "total_companies": total_companies,
            "industries_count": len(set(r["industry"] for r in results if r.get("industry"))),
            "countries_count": len(set(r["country"] for r in results if r.get("country")))
        }
        
    except Exception as e:
        logger.error(f"Summary error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Summary error: {str(e)}")


@api_router.post("/purchase-managers/export")
async def export_purchase_managers(filters: PurchaseManagerFilter):
    """Export filtered purchase managers as CSV data."""
    try:
        # Build query (same as search)
        query = {}
        
        if filters.industries:
            query["industry"] = {"$in": filters.industries}
        
        if filters.countries:
            query["country"] = {"$in": filters.countries}
        
        if filters.seniority:
            query["seniority"] = {"$in": filters.seniority}
        
        if filters.keywords:
            query["$or"] = [
                {"keywords": {"$regex": filters.keywords.lower(), "$options": "i"}},
                {"seo_description": {"$regex": filters.keywords, "$options": "i"}},
                {"industry": {"$regex": filters.keywords, "$options": "i"}},
            ]
        
        # Limit export to 1000 records
        cursor = db.purchase_managers.find(query, {"_id": 0}).limit(1000)
        results = await cursor.to_list(1000)
        
        # Convert to CSV
        import csv
        import io
        
        output = io.StringIO()
        if results:
            writer = csv.DictWriter(output, fieldnames=results[0].keys())
            writer.writeheader()
            writer.writerows(results)
        
        return {
            "csv_data": output.getvalue(),
            "record_count": len(results),
            "message": f"Exported {len(results)} records"
        }
        
    except Exception as e:
        logger.error(f"Export error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Export error: {str(e)}")


# ==================== END PURCHASE MANAGERS DATABASE ====================


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    for check in status_checks:
        if isinstance(check["timestamp"], str):
            check["timestamp"] = datetime.fromisoformat(check["timestamp"])
    return status_checks


app.include_router(api_router)


async def _ensure_indexes():
    try:
        await db.users.create_index("email", unique=True)
        await db.reports.create_index([("user_id", 1), ("created_at", -1)])
        await db.leads.create_index([("created_at", -1)])
    except Exception as exc:
        logger.warning("Index creation encountered a transient issue", exc_info=exc)


@app.on_event("startup")
async def startup_indexes():
    asyncio.create_task(_ensure_indexes())


# Configure CORS - handle wildcard properly
cors_origins_env = os.environ.get("CORS_ORIGINS", "*").strip('"').strip("'")
if cors_origins_env == "*":
    cors_origins = ["*"]
    allow_creds = False  # Cannot use credentials with wildcard origin
else:
    cors_origins = [origin.strip() for origin in cors_origins_env.split(",")]
    allow_creds = True

app.add_middleware(
    CORSMiddleware,
    allow_credentials=allow_creds,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
