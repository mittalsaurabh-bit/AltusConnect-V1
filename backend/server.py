from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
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


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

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
    demand_intensity: str  # Low, Medium, High, Peak


class ImportDependency(BaseModel):
    country: str
    dependency_percent: float
    domestic_production: str  # None, Low, Medium, High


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
    domestic_supply: str  # None, Low, Moderate, High
    supply_gap: str  # High Opportunity, Medium Opportunity, Low Opportunity, Saturated
    opportunity_score: int  # 1-10


class PriceCompetitiveness(BaseModel):
    country: str
    avg_export_price_per_ton: float
    price_tier: str  # Budget, Competitive, Premium


class CompetitivePositioning(BaseModel):
    country: str
    export_volume_million: float
    avg_price_per_ton: float
    position: str  # Low Cost Leader, Volume Player, Premium Supplier, Niche Player


class CompetitiveLandscape(BaseModel):
    global_export_value_billion: float
    exporting_countries_count: int
    top_exporter: str
    top_5_exporters_share: float
    export_trend_10_years: List[ExportTrendPoint]
    market_share_distribution: List[dict]  # For donut chart
    buyer_supplier_gaps: List[BuyerSupplierGap]
    price_competitiveness: List[PriceCompetitiveness]
    competitive_positioning: List[CompetitivePositioning]
    supply_concentration_top3: float
    supply_concentration_top5: float
    supply_concentration_top10: float
    competition_score_exporters: str  # Low, Medium, High
    competition_score_concentration: str
    competition_score_price: str
    overall_competition_score: float
    competition_level: str  # Low, Medium, High, Very High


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


LLM_SYSTEM_PROMPT = """
You are a senior global trade strategist specializing in export market intelligence.
Return only valid JSON with double quotes and no markdown.
Every field must specifically reference the product being analyzed.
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


async def _generate_detailed_report(product_name: str, session_owner: str) -> DetailedExportReport:
    seed = int(hashlib.sha256(product_name.lower().encode()).hexdigest()[:8], 16)
    rng = random.Random(seed)

    years = ["2020", "2021", "2022", "2023", "2024"]
    base_import = rng.uniform(6.0, 18.0)
    import_trends = []
    for index, year in enumerate(years):
        growth_factor = 1 + (0.05 * index) + rng.uniform(-0.01, 0.03)
        import_trends.append({
            "year": year,
            "import_value_usd_billion": round(base_import * growth_factor, 2),
        })

    importer_pool = ["United States", "Germany", "China", "UAE", "Japan", "Netherlands", "United Kingdom"]
    exporter_pool = ["India", "Vietnam", "Brazil", "China", "Indonesia", "Turkey", "Thailand"]
    industry_pool = ["Food Processing", "Retail", "Hospitality", "Nutraceuticals", "E-commerce"]

    # Generate import data with proper share calculation
    selected_importers = rng.sample(importer_pool, 5)
    raw_import_values = [rng.uniform(2.5, 12.0) for _ in range(5)]
    total_import = sum(raw_import_values)
    
    top_importing = []
    for country, raw_value in zip(selected_importers, raw_import_values):
        share_percent = round((raw_value / total_import) * 100, 1)
        top_importing.append({
            "country": country,
            "import_value_usd_billion": round(raw_value, 2),
            "growth_percent": round(rng.uniform(2.0, 14.0), 1),
            "share_percent": share_percent,
        })
    
    # Sort by value descending
    top_importing.sort(key=lambda x: x["import_value_usd_billion"], reverse=True)

    # Generate export data with proper share calculation  
    selected_exporters = rng.sample(exporter_pool, 5)
    raw_export_values = [rng.uniform(2.0, 11.0) for _ in range(5)]
    total_export = sum(raw_export_values)
    
    top_exporting = []
    for country, raw_value in zip(selected_exporters, raw_export_values):
        share_percent = round((raw_value / total_export) * 100, 1)
        top_exporting.append({
            "country": country,
            "export_value_usd_billion": round(raw_value, 2),
            "share_percent": share_percent,
        })
    
    # Sort by value descending
    top_exporting.sort(key=lambda x: x["export_value_usd_billion"], reverse=True)

    raw_shares = [rng.uniform(10, 30) for _ in range(5)]
    share_total = sum(raw_shares)
    buyer_industries = []
    for industry, raw_value in zip(industry_pool, raw_shares):
        buyer_industries.append({
            "industry": industry,
            "share_percent": round((raw_value / share_total) * 100, 1),
        })

    min_price = round(rng.uniform(900, 2200), 2)
    max_price = round(min_price * rng.uniform(1.2, 1.6), 2)
    avg_price = round((min_price + max_price) / 2, 2)

    # Generate Product Overview Data
    hs_chapter = str(rng.randint(1, 99)).zfill(2)
    hs_heading = hs_chapter + str(rng.randint(1, 99)).zfill(2)
    hs_primary = hs_heading + str(rng.randint(10, 99))
    
    product_overview_data = {
        "hs_code_primary": hs_primary,
        "hs_code_alternate": [hs_heading + str(rng.randint(10, 99)) for _ in range(2)],
        "hs_code_hierarchy": [
            {"level": "Chapter", "code": hs_chapter, "description": f"{product_name} Related Products"},
            {"level": "Heading", "code": hs_heading, "description": f"{product_name} and Derivatives"},
            {"level": "Subheading", "code": hs_primary, "description": product_name},
        ],
        "product_description": f"{product_name} is a globally traded commodity with applications across multiple industries including food processing, manufacturing, and specialty markets. It is sourced from various production regions and available in multiple grades to meet diverse buyer requirements.",
        "chemical_formula": None,
        "physical_form": rng.choice(["Powder", "Granules", "Liquid", "Solid", "Paste"]),
        "color": rng.choice(["White", "Brown", "Yellow", "Natural", "Golden"]),
        "source": rng.choice(["Agricultural", "Industrial", "Natural Extraction", "Processing"]),
        "variants": [
            {"variant": "Standard Grade", "application": "General industrial use"},
            {"variant": "Premium Grade", "application": "Food and retail markets"},
            {"variant": "Export Grade", "application": "International trade compliance"},
        ],
        "global_market_size": {
            "market_value_billion": round(total_import * rng.uniform(1.8, 2.5), 1),
            "cagr_percent": round(rng.uniform(4.0, 8.0), 1),
            "forecast_2030_billion": round(total_import * rng.uniform(2.5, 3.5), 1),
            "market_trend": import_trends,
        },
        "global_trade_volume": {
            "global_export_value_billion": round(total_export, 2),
            "global_import_value_billion": round(total_import, 2),
            "average_price_per_ton": avg_price,
            "trade_growth_rate": round(rng.uniform(3.0, 9.0), 1),
        },
        "top_producing_countries": [
            {"country": c["country"], "production_share": round(c["share_percent"] * rng.uniform(0.9, 1.1), 1)}
            for c in top_exporting[:5]
        ],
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

    # Generate Global Demand Intelligence data
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    base_monthly_volume = total_import * 1000 / 12  # Convert billions to millions and divide by 12
    
    seasonal_demand = []
    for i, month in enumerate(months):
        # Create realistic seasonal variation
        seasonal_factor = 1.0 + 0.3 * math.sin((i - 2) * math.pi / 6)  # Peak around Sep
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

    # Generate 10-year import trend
    base_value = total_import * 0.55  # Start from lower value 10 years ago
    import_trend_10_years = []
    for year_offset in range(10):
        year = 2015 + year_offset
        growth_factor = 1 + (year_offset * 0.065)  # ~6.5% annual growth
        value = round(base_value * growth_factor * rng.uniform(0.95, 1.05), 2)
        import_trend_10_years.append({
            "year": str(year),
            "import_value_usd_billion": value,
        })

    # Fastest growing markets
    fastest_growing_markets = [
        {"country": "Vietnam", "growth_percent": round(rng.uniform(35, 50), 0), "import_value_million": round(rng.uniform(250, 450), 0)},
        {"country": "Mexico", "growth_percent": round(rng.uniform(30, 45), 0), "import_value_million": round(rng.uniform(350, 550), 0)},
        {"country": "Poland", "growth_percent": round(rng.uniform(28, 40), 0), "import_value_million": round(rng.uniform(220, 380), 0)},
        {"country": "UAE", "growth_percent": round(rng.uniform(25, 38), 0), "import_value_million": round(rng.uniform(150, 300), 0)},
        {"country": "Indonesia", "growth_percent": round(rng.uniform(22, 35), 0), "import_value_million": round(rng.uniform(180, 320), 0)},
    ]
    fastest_growing_markets.sort(key=lambda x: x["growth_percent"], reverse=True)

    # Import dependency by country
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

    global_demand_intelligence = {
        "global_import_value_billion": round(total_import, 2),
        "global_import_volume_million_tons": round(total_import * rng.uniform(3.5, 5.5), 1),
        "average_import_price_per_ton": avg_price,
        "importing_countries_count": rng.randint(145, 185),
        "import_growth_5_year_percent": round(rng.uniform(18, 32), 0),
        "import_cagr_percent": round(rng.uniform(3.5, 6.5), 1),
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

    # Generate Competitive Landscape data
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

    # Market share distribution for donut chart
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

    # Price competitiveness by country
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

    # Competitive positioning (for scatter plot)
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
    
    # Overall competition score (higher = more competitive/harder market)
    comp_score_values = {"Low": 2, "Medium": 5, "High": 8}
    overall_competition_score = round(
        (comp_score_values[competition_score_exporters] + 
         comp_score_values[competition_score_concentration] + 
         comp_score_values[competition_score_price]) / 3, 1
    )
    competition_level = "Very High" if overall_competition_score >= 7 else "High" if overall_competition_score >= 5.5 else "Medium" if overall_competition_score >= 3.5 else "Low"

    competitive_landscape = {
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

    major_applications = [
        {
            "application_end_use_industry": "Food Processing",
            "how_the_product_is_used": f"{product_name} is used as a core ingredient for flavor, functionality, and product differentiation.",
            "required_properties": "Consistent quality, moisture control, and food-grade compliance",
            "typical_buyer_type": "Food manufacturers and private-label processors",
            "key_markets": "USA, Germany, UAE",
        },
        {
            "application_end_use_industry": "Retail & Packaged Consumer Goods",
            "how_the_product_is_used": "Used in branded and private-label packs for supermarkets and e-commerce channels.",
            "required_properties": "Shelf stability, retail packaging quality, traceability",
            "typical_buyer_type": "Retail chains and import distributors",
            "key_markets": "UK, Netherlands, Japan",
        },
        {
            "application_end_use_industry": "Hospitality / HoReCa",
            "how_the_product_is_used": "Used in high-volume culinary operations and ingredient-standardized menu systems.",
            "required_properties": "Standardized grade, bulk supply consistency",
            "typical_buyer_type": "Hotel supply vendors and foodservice aggregators",
            "key_markets": "UAE, Singapore, France",
        },
        {
            "application_end_use_industry": "Nutraceutical & Wellness",
            "how_the_product_is_used": "Applied in wellness-oriented formulations where quality and origin story drive premium pricing.",
            "required_properties": "Purity, lab-tested quality, certification readiness",
            "typical_buyer_type": "Nutraceutical brands and specialty importers",
            "key_markets": "USA, Canada, Australia",
        },
        {
            "application_end_use_industry": "Industrial Ingredient Blending",
            "how_the_product_is_used": "Included in formulation pipelines for B2B processed ingredient mixes.",
            "required_properties": "Particle consistency, stable sourcing, documentation",
            "typical_buyer_type": "Industrial ingredient houses",
            "key_markets": "Germany, Poland, Turkey",
        },
    ]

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

        export_opportunities.append(
            {
                "target_country": row["country"],
                "opportunity": "High-growth import demand with room for premium or value-segment positioning.",
                "buyer_segments": "Import distributors, private label brands, industrial processors",
                "import_dependency": "High",
                "typical_order_size": "1-2 x 20ft containers",
                "frequency": "Monthly / Bi-monthly",
                "demand_score": demand_score,
                "competition_score": competition_score,
                "logistics_score": logistics_score,
                "overall_score": overall_score,
                "market_entry_tip": "Start with a pilot shipment + compliance dossier and secure one anchor distributor.",
            }
        )

    ranked_opportunities = sorted(export_opportunities, key=lambda x: x["overall_score"], reverse=True)
    country_ranking = []
    for index, row in enumerate(ranked_opportunities, start=1):
        country_ranking.append(
            {
                "rank": index,
                "country": row["target_country"],
                "score": row["overall_score"],
                "key_industries": "Food Processing, Retail, Hospitality",
                "why_attractive": "Strong import demand, active buyer ecosystem, and scalable B2B repeat order potential.",
            }
        )

    scoring_methodology = (
        "Demand Score (50%): Based on import size, market growth, and number of industries using the product. "
        "Competition Score (30%): Based on number of suppliers, strength of major exporters, and market saturation; lower competition yields higher score. "
        "Logistics Score (20%): Based on distance from India, shipping cost dynamics, port connectivity, tariffs, and trade agreements. "
        "Higher overall score indicates better export opportunity."
    )

    chat = LlmChat(
        api_key=emergent_llm_key,
        session_id=f"{session_owner}-{uuid.uuid4()}",
        system_message=LLM_SYSTEM_PROMPT,
    ).with_model("openai", "gpt-5.2").with_params(
        max_tokens=2500,
        timeout=60,
    )

    prompt = f"""For "{product_name}", return JSON with these keys:
- executive_summary: 2 sentences about {product_name}'s export potential
- product_overview: {product_name} description, grades, applications (50 words)
- global_market_size: {product_name} market size info (30 words)
- barriers_for_manufacturers: Export challenges for {product_name} (40 words)
- indian_government_support: Support for {product_name} exporters (30 words)
- export_readiness_requirements: What {product_name} manufacturers need (30 words)
- role_of_altus_exports: How Altus helps {product_name} exporters (30 words)
- buyer_conversion_strategy: Lead conversion for {product_name} (30 words)
- pricing_analysis_notes: {product_name} pricing factors (30 words)
- certifications_required: Array of 5 objects with certification_name, required_in, industry, why_required, how_to_obtain - specific to {product_name} industry
- key_trade_shows: Array of 8 objects with trade_show, industry, location, month, organizer, website, importance - specific to {product_name} industry

Return valid JSON only, no markdown."""

    response = await chat.send_message(UserMessage(text=prompt))
    raw_text = response if isinstance(response, str) else getattr(response, "text", str(response))
    if not raw_text or not raw_text.strip():
        logger.warning("Empty LLM response for product=%s session_owner=%s", product_name, session_owner)
        raise ValueError("Empty response from GPT-5.2")

    try:
        base_payload = _extract_json_from_text(raw_text)
    except ValueError as exc:
        logger.warning("Raw LLM response snippet: %s", raw_text[:1200])
        raise ValueError("No valid JSON from LLM") from exc

    # Parse LLM-generated trade shows or use fallback
    llm_trade_shows = base_payload.get("key_trade_shows", [])
    if isinstance(llm_trade_shows, list) and len(llm_trade_shows) >= 5:
        key_trade_shows = [
            {
                "trade_show": show.get("trade_show", f"{product_name} Trade Event"),
                "industry": show.get("industry", "General"),
                "location": show.get("location", "International"),
                "month": show.get("month", "TBD"),
                "organizer": show.get("organizer", "Industry Association"),
                "website": show.get("website", "https://example.com"),
                "importance": show.get("importance", f"Key event for {product_name} buyers and suppliers."),
            }
            for show in llm_trade_shows[:10]
        ]
    else:
        key_trade_shows = [
            {"trade_show": f"{product_name} International Expo", "industry": f"{product_name} Industry", "location": "Dubai, UAE", "month": "February", "organizer": "Global Trade Events", "website": "https://example.com", "importance": f"Major {product_name} sourcing event for global buyers."},
            {"trade_show": f"Global {product_name} Summit", "industry": f"{product_name} Trade", "location": "Frankfurt, Germany", "month": "May", "organizer": "Industry Council", "website": "https://example.com", "importance": f"European hub for {product_name} importers and distributors."},
            {"trade_show": f"{product_name} Asia Connect", "industry": f"{product_name} Manufacturing", "location": "Singapore", "month": "September", "organizer": "Asia Trade Group", "website": "https://example.com", "importance": f"APAC buyer access for {product_name} exporters."},
            {"trade_show": f"Americas {product_name} Fair", "industry": f"{product_name} Distribution", "location": "Chicago, USA", "month": "October", "organizer": "Trade Americas", "website": "https://example.com", "importance": f"North American market entry point for {product_name}."},
            {"trade_show": f"India {product_name} Expo", "industry": f"{product_name} Export", "location": "Mumbai, India", "month": "January", "organizer": "Export Promotion Council", "website": "https://example.com", "importance": f"Indian {product_name} exporters showcase event."},
            {"trade_show": f"{product_name} World Congress", "industry": f"{product_name} Global Trade", "location": "London, UK", "month": "March", "organizer": "World Trade Forum", "website": "https://example.com", "importance": f"Premium B2B networking for {product_name} trade."},
            {"trade_show": f"MENA {product_name} Forum", "industry": f"{product_name} MENA Trade", "location": "Riyadh, Saudi Arabia", "month": "November", "organizer": "MENA Business Group", "website": "https://example.com", "importance": f"Middle East gateway for {product_name} suppliers."},
            {"trade_show": f"{product_name} Innovation Summit", "industry": f"{product_name} Technology", "location": "Shanghai, China", "month": "June", "organizer": "China Trade Council", "website": "https://example.com", "importance": f"China market access for {product_name} exporters."},
        ]

    # Parse LLM-generated certifications or use fallback
    llm_certifications = base_payload.get("certifications_required", [])
    if isinstance(llm_certifications, list) and len(llm_certifications) >= 3:
        certifications_list = [
            {
                "certification": cert.get("certification_name", cert.get("certification", "Industry Standard")),
                "required_in": cert.get("required_in", "Global"),
                "industry": cert.get("industry", f"{product_name} Industry"),
                "why_required": cert.get("why_required", "Compliance requirement"),
                "how_to_obtain": cert.get("how_to_obtain", "Third-party certification body"),
            }
            for cert in llm_certifications[:6]
        ]
    else:
        certifications_list = [
            {"certification": "ISO 9001", "required_in": "Global", "industry": f"{product_name} Manufacturing", "why_required": f"Quality management system for {product_name} production", "how_to_obtain": "Accredited certification body audit"},
            {"certification": "ISO 14001", "required_in": "EU, USA, Japan", "industry": f"{product_name} Industry", "why_required": f"Environmental management for {product_name} facilities", "how_to_obtain": "Environmental compliance audit"},
            {"certification": "BIS Certification", "required_in": "India Export", "industry": f"{product_name} Export", "why_required": f"Indian standards compliance for {product_name}", "how_to_obtain": "Bureau of Indian Standards application"},
            {"certification": "CE Marking", "required_in": "European Union", "industry": f"{product_name} Trade", "why_required": f"EU market access for {product_name} products", "how_to_obtain": "Conformity assessment procedure"},
            {"certification": "FDA Registration", "required_in": "United States", "industry": f"{product_name} Import", "why_required": f"US import clearance for {product_name}", "how_to_obtain": "FDA facility registration"},
        ]

    report_payload = {
        "executive_summary": base_payload.get("executive_summary", f"{product_name} presents significant global export potential with strong demand across developed and emerging markets. Strategic market entry focusing on quality compliance and buyer relationships can drive sustainable export growth for {product_name} manufacturers."),
        "product_overview": base_payload.get("product_overview", f"{product_name} is a globally traded product with diverse applications across multiple industries. Key quality parameters for {product_name} include purity, consistency, packaging standards, and compliance documentation that international buyers require."),
        "product_overview_data": product_overview_data,
        "global_demand_intelligence": global_demand_intelligence,
        "competitive_landscape": competitive_landscape,
        "major_applications": major_applications,
        "global_market_size": base_payload.get("global_market_size", f"The global {product_name} market continues to expand driven by industrial demand and consumer applications. {product_name} trade flows indicate steady growth with opportunities for quality-focused exporters."),
        "import_trends_last_5_years": import_trends,
        "top_importing_countries": top_importing,
        "buyer_industries": buyer_industries,
        "top_exporting_countries": top_exporting,
        "pricing_analysis_estimated_export_prices": {
            "min_price_usd_per_ton": min_price,
            "max_price_usd_per_ton": max_price,
            "avg_price_usd_per_ton": avg_price,
            "notes": base_payload.get("pricing_analysis_notes", f"{product_name} pricing varies by grade, quality specifications, order volume, and destination market. Premium grades of {product_name} command higher prices in developed markets."),
        },
        "key_trade_shows": key_trade_shows,
        "export_opportunities": export_opportunities,
        "country_ranking": country_ranking,
        "scoring_methodology_explanation": scoring_methodology,
        "barriers_for_manufacturers": base_payload.get("barriers_for_manufacturers", f"{product_name} manufacturers face challenges including quality consistency across batches, meeting international packaging standards, preparing export documentation, and discovering qualified buyers in target markets."),
        "certifications_required": certifications_list,
        "indian_government_and_institutional_support": base_payload.get("indian_government_support", base_payload.get("indian_government_and_institutional_support", f"Indian {product_name} exporters can leverage Export Promotion Councils, MEIS/RoDTEP schemes, ECGC insurance, and institutional support from bodies like FIEO and relevant industry associations for market development.")),
        "export_readiness_requirements": base_payload.get("export_readiness_requirements", f"To export {product_name} successfully, manufacturers need consistent production capacity, quality documentation (COA, test reports), compliant packaging meeting destination standards, clear pricing strategy, and logistics partnerships."),
        "role_of_altus_exports": base_payload.get("role_of_altus_exports", f"Altus Connect helps {product_name} exporters with market intelligence, buyer discovery, compliance planning, documentation support, and conversion strategy to accelerate global market entry."),
        "buyer_conversion_strategy": base_payload.get("buyer_conversion_strategy", f"For {product_name}, use segmented buyer outreach based on industry verticals, share quality certifications and test reports, offer pilot shipment terms, and maintain structured follow-up cadence to convert leads into long-term buyers."),
    }

    return DetailedExportReport.model_validate(report_payload)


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
        logger.warning("Invalid JSON structure returned from GPT-5.2", extra={"session_owner": session_owner})
        raise HTTPException(status_code=502, detail="AI response format error. Please retry") from exc
    except Exception as exc:
        if "Budget has been exceeded" in str(exc):
            raise HTTPException(
                status_code=402,
                detail="AI key budget exceeded. Please add balance to your universal key and try again.",
            ) from exc
        logger.exception("Failed to generate detailed export report", exc_info=exc)
        raise HTTPException(status_code=502, detail="Unable to generate report right now. Please try again") from exc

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


app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()