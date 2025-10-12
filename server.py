from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ValidationError
from typing import List, Optional, Dict, Union, Any
import google.generativeai as genai
import json
import re
import os
from pypdf import PdfReader
from io import BytesIO
import logging
from datetime import datetime
import hashlib
from pathlib import Path
import asyncio
import aiohttp
import numpy as np
from openai import OpenAI
from sklearn.metrics.pairwise import cosine_similarity
from dotenv import load_dotenv
import pymongo
from pymongo import MongoClient
from bson.objectid import ObjectId

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI
app = FastAPI(
    title="Optimized Unified Skill, Interest & Semantic Analysis API",
    version="5.0.0",
    description="OPTIMIZED: Only 2 Gemini calls total (1 per document) - Skills + Interests extracted together"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure APIs
GEMINI_API_KEY = os.getenv("GEMINI_API")
OPENAI_API_KEY = os.getenv("OPENAI_KEY")

if not GEMINI_API_KEY:
    logger.warning("⚠️ GEMINI_API key not found in environment variables")
if not OPENAI_API_KEY:
    logger.warning("⚠️ OPENAI_KEY not found in environment variables")

genai.configure(api_key=GEMINI_API_KEY or "")
openai_client = OpenAI(api_key=OPENAI_API_KEY or "")

# Configure MongoDB
MONGODB_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DATABASE_NAME = "citihack"

try:
    mongo_client = MongoClient(MONGODB_URI)
    db = mongo_client[DATABASE_NAME]
    students_collection = db.students
    logger.info("✅ MongoDB connection established")
except Exception as e:
    logger.error(f"❌ MongoDB connection failed: {e}")
    mongo_client = None
    db = None
    students_collection = None

# ==================== DIRECTORY STRUCTURE ====================
BASE_DIR = Path("analysis_data")
STUDENT_DATA_DIR = BASE_DIR / "student_data"
JOB_DATA_DIR = BASE_DIR / "job_data"
ONTOLOGY_DIR = BASE_DIR / "ontologies"
MATCHES_DIR = BASE_DIR / "matches"
SKILL_MATCHES_DIR = MATCHES_DIR / "skill_matches"
INTEREST_MATCHES_DIR = MATCHES_DIR / "interest_matches"
VECTOR_DB_DIR = BASE_DIR / "vector_db"
UNIFIED_MATCHES_DIR = MATCHES_DIR / "unified_matches"

# Create all directories
for directory in [BASE_DIR, STUDENT_DATA_DIR, JOB_DATA_DIR, ONTOLOGY_DIR, MATCHES_DIR, 
                  SKILL_MATCHES_DIR, INTEREST_MATCHES_DIR, VECTOR_DB_DIR, UNIFIED_MATCHES_DIR]:
    directory.mkdir(exist_ok=True)

# ==================== ONTOLOGY LOADING AND UTILITIES ====================
def load_skill_ontology() -> dict:
    """Load the skill ontology from JSON file"""
    ontology_path = ONTOLOGY_DIR / "skill_ontology.json"
    try:
        if ontology_path.exists():
            with open(ontology_path, 'r') as f:
                return json.load(f)
    except Exception as e:
        logger.error(f"Error loading skill ontology: {e}")
    return {}

def load_interest_ontology() -> dict:
    """Load the interest ontology from JSON file"""
    ontology_path = ONTOLOGY_DIR / "interest_ontology.json"
    try:
        if ontology_path.exists():
            with open(ontology_path, 'r') as f:
                return json.load(f)
    except Exception as e:
        logger.error(f"Error loading interest ontology: {e}")
    return {}

def extract_skills_with_ontology(text: str) -> list:
    """Extract skills from text using ontology-based matching"""
    skill_ontology = load_skill_ontology()
    text_lower = text.lower()
    found_skills = []
    
    for skill_name, skill_info in skill_ontology.items():
        # Check primary skill name
        if skill_name.lower() in text_lower:
            context_idx = text_lower.find(skill_name.lower())
            context = get_context_around_position(text, context_idx, 50)
            found_skills.append({
                "name": skill_name,
                "category": skill_info.get("category", "unknown"),
                "context": context,
                "confidence": 0.9,
                "matched_variant": skill_name
            })
        
        # Check aliases
        for alias in skill_info.get("aliases", []):
            if alias.lower() in text_lower:
                context_idx = text_lower.find(alias.lower())
                context = get_context_around_position(text, context_idx, 50)
                found_skills.append({
                    "name": skill_name,  # Use canonical name
                    "category": skill_info.get("category", "unknown"),
                    "context": context,
                    "confidence": 0.85,
                    "matched_variant": alias
                })
    
    # Remove duplicates and sort by confidence
    unique_skills = {}
    for skill in found_skills:
        key = skill["name"]
        if key not in unique_skills or skill["confidence"] > unique_skills[key]["confidence"]:
            unique_skills[key] = skill
    
    return list(unique_skills.values())

def extract_interests_with_ontology(text: str) -> dict:
    """Extract interests from text using ontology-based matching"""
    interest_ontology = load_interest_ontology()
    text_lower = text.lower()
    
    technical_interests = []
    domain_interests = []
    
    # Extract technical interests
    tech_interests = interest_ontology.get("technical_interests", {})
    for interest_name, interest_info in tech_interests.items():
        score = 0
        matched_keywords = []
        
        # Check keywords
        for keyword in interest_info.get("keywords", []):
            if keyword.lower() in text_lower:
                score += 1
                matched_keywords.append(keyword)
        
        # Check technologies
        for tech in interest_info.get("technologies", []):
            if tech.lower() in text_lower:
                score += 2  # Technologies have higher weight
                matched_keywords.append(tech)
        
        # Check indicators
        for indicator in interest_info.get("indicators", []):
            if indicator.lower() in text_lower:
                score += 1.5
                matched_keywords.append(indicator)
        
        if score > 0:
            technical_interests.append({
                "name": interest_name,
                "category": interest_info.get("category", "unknown"),
                "confidence": min(score / 5.0, 1.0),  # Normalize to 0-1
                "evidence": matched_keywords,
                "depth_level": "intermediate"
            })
    
    # Extract domain interests
    domain_interests_data = interest_ontology.get("domain_interests", {})
    for domain_name, domain_info in domain_interests_data.items():
        score = 0
        matched_keywords = []
        
        # Check keywords
        for keyword in domain_info.get("keywords", []):
            if keyword.lower() in text_lower:
                score += 1
                matched_keywords.append(keyword)
        
        # Check indicators
        for indicator in domain_info.get("indicators", []):
            if indicator.lower() in text_lower:
                score += 2
                matched_keywords.append(indicator)
        
        if score > 0:
            domain_interests.append({
                "name": domain_name,
                "industry": domain_info.get("industry", "technology"),
                "confidence": min(score / 3.0, 1.0),  # Normalize to 0-1
                "evidence": matched_keywords,
                "project_count": 0
            })
    
    return {
        "technical_interests": technical_interests,
        "domain_interests": domain_interests
    }

def get_context_around_position(text: str, position: int, context_length: int = 50) -> str:
    """Get context around a specific position in text"""
    start = max(0, position - context_length)
    end = min(len(text), position + context_length)
    return text[start:end].replace('\n', ' ').strip()

def enhance_extraction_with_ontology(gemini_result: dict, text: str) -> dict:
    """Enhance Gemini extraction results with ontology-based findings"""
    ontology_skills = extract_skills_with_ontology(text)
    ontology_interests = extract_interests_with_ontology(text)
    
    # Merge and enhance skills
    enhanced_skills = list(gemini_result.get("skills", {}).get("extracted_skills", []))
    gemini_skill_names = {skill.get("name", "").lower() for skill in enhanced_skills}
    
    for ont_skill in ontology_skills:
        if ont_skill["name"].lower() not in gemini_skill_names:
            enhanced_skills.append({
                "name": ont_skill["name"],
                "context": ont_skill["context"],
                "confidence": ont_skill["confidence"],
                "section_found": "ontology_match",
                "category": ont_skill["category"]
            })
    
    # Merge and enhance interests
    enhanced_result = gemini_result.copy()
    
    # Update skills section
    if "skills" not in enhanced_result:
        enhanced_result["skills"] = {}
    enhanced_result["skills"]["extracted_skills"] = enhanced_skills
    
    # Enhance technical interests
    if "interests" not in enhanced_result:
        enhanced_result["interests"] = {}
    
    existing_tech = enhanced_result["interests"].get("technical_interests", [])
    for ont_interest in ontology_interests["technical_interests"]:
        existing_tech.append({
            "name": ont_interest["name"],
            "category": ont_interest["category"],
            "confidence": ont_interest["confidence"],
            "evidence": ont_interest["evidence"],
            "depth_level": ont_interest["depth_level"]
        })
    enhanced_result["interests"]["technical_interests"] = existing_tech
    
    # Enhance domain interests
    existing_domain = enhanced_result["interests"].get("domain_interests", [])
    for ont_domain in ontology_interests["domain_interests"]:
        existing_domain.append({
            "name": ont_domain["name"],
            "industry": ont_domain["industry"],
            "confidence": ont_domain["confidence"],
            "evidence": ont_domain["evidence"],
            "project_count": ont_domain["project_count"]
        })
    enhanced_result["interests"]["domain_interests"] = existing_domain
    
    return enhanced_result

# File paths
SKILL_ONTOLOGY_FILE = ONTOLOGY_DIR / "skill_ontology.json"
INTEREST_ONTOLOGY_FILE = ONTOLOGY_DIR / "interest_ontology.json"

# ==================== PYDANTIC MODELS ====================

class ExtractedSkill(BaseModel):
    name: str
    category: str
    confidence: float
    context: str
    level: str
    aliases: List[str] = []
    related_skills: List[str] = []

class TechnicalInterest(BaseModel):
    name: str
    category: str
    confidence: float
    evidence: List[str] = []
    depth_level: str

class DomainInterest(BaseModel):
    name: str
    industry: str
    confidence: float
    evidence: List[str] = []
    project_count: int = 0

class ProjectAnalysis(BaseModel):
    name: str
    description: str
    technologies: List[str] = []
    domain: str
    complexity_score: float
    innovation_score: float
    is_personal_project: bool
    github_url: Optional[str] = None

class GitHubProfile(BaseModel):
    username: str
    profile_url: str
    repositories: List[Dict[str, Any]] = []
    total_repos: int = 0
    total_stars: int = 0
    total_forks: int = 0
    languages: Dict[str, int] = {}
    topics: List[str] = []
    contribution_activity: Dict[str, Any] = {}
    bio: Optional[str] = None

class SkillExtractionResult(BaseModel):
    file_hash: str
    total_skills_found: int
    skills_by_category: Dict[str, List[ExtractedSkill]]
    all_skills: List[str]
    skill_density: float
    extraction_metadata: Dict[str, Any]
    extracted_at: str

class InterestProfile(BaseModel):
    file_hash: str
    technical_interests: List[TechnicalInterest] = []
    domain_interests: List[DomainInterest] = []
    project_analysis: List[ProjectAnalysis] = []
    github_profile: Optional[GitHubProfile] = None
    interest_evolution: Dict[str, Any] = {}
    passion_indicators: Dict[str, Any] = {}
    extracted_at: str

class VectorEmbedding(BaseModel):
    file_hash: str
    vector: List[float]
    text_content: str
    embedding_model: str
    created_at: str

class SemanticMatchResult(BaseModel):
    resume_hash: str
    job_hash: str
    cosine_similarity: float
    semantic_score: float
    match_timestamp: str

class SkillMatchResult(BaseModel):
    resume_hash: str
    job_hash: str
    overall_skill_match: float
    matching_skills: List[str]
    missing_skills: List[str]
    additional_skills: List[str]
    skill_gap_analysis: Dict[str, Any]
    recommendations: List[str] = []
    match_timestamp: str

class InterestMatchResult(BaseModel):
    resume_hash: str
    job_hash: str
    overall_interest_match: float
    technical_interest_match: float
    domain_interest_match: float
    passion_alignment: float
    growth_potential: float
    cultural_fit: float
    detailed_analysis: Dict[str, Any]
    recommendations: List[str] = []
    match_timestamp: str

class UnifiedMatchResult(BaseModel):
    resume_hash: str
    job_hash: str
    final_score: float
    skill_score: float
    interest_score: float
    semantic_score: float
    weightage: Dict[str, float]
    detailed_breakdown: Dict[str, Any]
    overall_recommendations: List[str]
    match_quality: str
    match_timestamp: str

class ComprehensiveProfile(BaseModel):
    file_hash: str
    file_name: str
    skills: SkillExtractionResult
    interests: InterestProfile
    github_username: Optional[str] = None
    analysis_timestamp: str

# ==================== UTILITY FUNCTIONS ====================

def generate_file_hash(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()

def generate_text_hash(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()

def extract_text_from_pdf(pdf_file: bytes) -> str:
    try:
        reader = PdfReader(BytesIO(pdf_file))
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")

def extract_github_username_from_resume(text: str) -> Optional[str]:
    github_patterns = [
        r'github\.com/([a-zA-Z0-9_-]+)',
        r'@([a-zA-Z0-9_-]+)\s*(?:github|GitHub)',
        r'GitHub:\s*([a-zA-Z0-9_-]+)',
        r'github\.com/([^/\s]+)'
    ]
    
    for pattern in github_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            username = match.group(1)
            if username not in ['github', 'repositories', 'projects', 'code']:
                return username
    return None

async def fetch_github_profile(username: str) -> Optional[GitHubProfile]:
    base_url = "https://api.github.com"
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(f"{base_url}/users/{username}") as response:
                if response.status != 200:
                    logger.warning(f"GitHub user {username} not found")
                    return None
                user_data = await response.json()
            
            async with session.get(f"{base_url}/users/{username}/repos?per_page=100&sort=updated") as response:
                repos_data = await response.json() if response.status == 200 else []
            
            repositories = []
            total_stars = 0
            total_forks = 0
            languages = {}
            topics = []
            
            for repo in repos_data:
                if not repo.get('fork', False):
                    repo_info = {
                        "name": repo.get('name', ''),
                        "description": repo.get('description', ''),
                        "language": repo.get('language', ''),
                        "stars": repo.get('stargazers_count', 0),
                        "forks": repo.get('forks_count', 0),
                        "topics": repo.get('topics', []),
                        "created_at": repo.get('created_at', ''),
                        "updated_at": repo.get('updated_at', ''),
                        "url": repo.get('html_url', '')
                    }
                    repositories.append(repo_info)
                    
                    total_stars += repo.get('stargazers_count', 0)
                    total_forks += repo.get('forks_count', 0)
                    
                    lang = repo.get('language')
                    if lang:
                        languages[lang] = languages.get(lang, 0) + 1
                    
                    topics.extend(repo.get('topics', []))
            
            return GitHubProfile(
                username=username,
                profile_url=f"https://github.com/{username}",
                repositories=repositories,
                total_repos=len(repositories),
                total_stars=total_stars,
                total_forks=total_forks,
                languages=languages,
                topics=list(set(topics)),
                bio=user_data.get('bio', ''),
                contribution_activity={}
            )
            
    except Exception as e:
        logger.error(f"Error fetching GitHub profile for {username}: {e}")
        return None

# ==================== VECTOR EMBEDDING FUNCTIONS ====================

def get_embedding_vector(text: str) -> Optional[List[float]]:
    """Generate OpenAI embedding vector for semantic matching"""
    embedding_model = "text-embedding-3-small"
    
    try:
        # Limit text length to prevent timeouts
        if len(text) > 8000:
            text = text[:8000]
            
        response = openai_client.embeddings.create(
            model=embedding_model,
            input=text,
            timeout=30  # 30 second timeout
        )
        return response.data[0].embedding
    except Exception as e:
        logger.error(f"Error generating embedding: {e}")
        return None

def safe_generate_and_save_embedding(file_hash: str, text: str, doc_type: str):
    """Safely generate and save embedding with proper error handling"""
    logger.info(f"📊 Generating {doc_type} vector...")
    try:
        vector = get_embedding_vector(text)
        if vector:
            save_vector_embedding(file_hash, vector, text, doc_type)
            logger.info(f"✅ {doc_type.title()} vector saved")
        else:
            logger.warning(f"⚠️ {doc_type.title()} vector generation failed, continuing without embedding")
    except Exception as e:
        logger.warning(f"⚠️ {doc_type.title()} vector generation failed: {e}, continuing without embedding")

def save_vector_embedding(file_hash: str, vector: List[float], text_content: str, doc_type: str):
    """Save vector embedding to file"""
    embedding_data = VectorEmbedding(
        file_hash=file_hash,
        vector=vector,
        text_content=text_content[:500],
        embedding_model="text-embedding-3-small",
        created_at=datetime.now().isoformat()
    )
    
    vector_file = VECTOR_DB_DIR / f"{file_hash}_{doc_type}_vector.json"
    with open(vector_file, 'w') as f:
        json.dump(embedding_data.dict(), f, indent=2)

def load_vector_embedding(file_hash: str, doc_type: str) -> Optional[VectorEmbedding]:
    """Load vector embedding from file"""
    vector_file = VECTOR_DB_DIR / f"{file_hash}_{doc_type}_vector.json"
    
    if not vector_file.exists():
        return None
    
    with open(vector_file, 'r') as f:
        data = json.load(f)
        return VectorEmbedding(**data)

def calculate_semantic_match(resume_vector: List[float], job_vector: List[float]) -> float:
    """Calculate cosine similarity between two vectors"""
    resume_arr = np.array(resume_vector).reshape(1, -1)
    job_arr = np.array(job_vector).reshape(1, -1)
    
    similarity = cosine_similarity(resume_arr, job_arr)[0][0]
    return round(similarity * 100, 2)

# ==================== ONTOLOGY MANAGEMENT ====================

def create_skill_ontology() -> Dict[str, Any]:
    return {
        "javascript": {"category": "programming_language", "aliases": ["js", "ecmascript"], "related": ["typescript", "node.js", "react"], "level": "core"},
        "python": {"category": "programming_language", "aliases": ["py", "python3"], "related": ["django", "flask", "pandas"], "level": "core"},
        "react": {"category": "frontend_framework", "aliases": ["reactjs", "react.js"], "related": ["jsx", "redux", "next.js"], "level": "core"},
        "node.js": {"category": "backend_runtime", "aliases": ["nodejs", "node"], "related": ["express", "npm"], "level": "core"},
        "mongodb": {"category": "database", "aliases": ["mongo"], "related": ["nosql", "mongoose"], "level": "core"},
        "aws": {"category": "cloud_platform", "aliases": ["amazon web services"], "related": ["ec2", "s3", "lambda"], "level": "core"},
        "docker": {"category": "containerization", "aliases": [], "related": ["kubernetes", "devops"], "level": "intermediate"},
        "tensorflow": {"category": "ml_framework", "aliases": [], "related": ["machine learning", "deep learning"], "level": "advanced"}
    }

def create_interest_ontology() -> Dict[str, Any]:
    return {
        "technical_interests": {
            "web_development": {
                "keywords": ["frontend", "backend", "fullstack", "web app"],
                "technologies": ["html", "css", "javascript", "react", "node.js"],
                "indicators": ["portfolio website", "responsive design"]
            },
            "machine_learning": {
                "keywords": ["ml", "ai", "deep learning", "neural network"],
                "technologies": ["tensorflow", "pytorch", "scikit-learn"],
                "indicators": ["model training", "prediction"]
            }
        },
        "domain_interests": {
            "fintech": {
                "keywords": ["finance", "banking", "payment", "trading"],
                "indicators": ["financial app", "payment gateway"]
            },
            "healthcare": {
                "keywords": ["health", "medical", "patient", "diagnosis"],
                "indicators": ["health app", "medical records"]
            }
        }
    }

def save_ontologies():
    skill_ontology = create_skill_ontology()
    interest_ontology = create_interest_ontology()
    
    with open(SKILL_ONTOLOGY_FILE, 'w') as f:
        json.dump(skill_ontology, f, indent=2)
    
    with open(INTEREST_ONTOLOGY_FILE, 'w') as f:
        json.dump(interest_ontology, f, indent=2)

def load_skill_ontology() -> Dict[str, Any]:
    if SKILL_ONTOLOGY_FILE.exists():
        with open(SKILL_ONTOLOGY_FILE, 'r') as f:
            return json.load(f)
    save_ontologies()
    return create_skill_ontology()

def load_interest_ontology() -> Dict[str, Any]:
    if INTEREST_ONTOLOGY_FILE.exists():
        with open(INTEREST_ONTOLOGY_FILE, 'r') as f:
            return json.load(f)
    save_ontologies()
    return create_interest_ontology()

# ==================== OPTIMIZED GEMINI CALLS (2 TOTAL) ====================

def analyze_resume_complete(text: str, github_data: Optional[GitHubProfile] = None) -> tuple[SkillExtractionResult, InterestProfile]:
    """
    🚀 OPTIMIZED: Single Gemini call extracts BOTH skills AND interests from resume
    """
    
    github_context = ""
    if github_data:
        github_context = f"""
GITHUB PROFILE DATA:
- Username: {github_data.username}
- Total Repositories: {github_data.total_repos}
- Programming Languages: {list(github_data.languages.keys())}
- Repository Topics: {github_data.topics}
- Bio: {github_data.bio or 'No bio'}

TOP REPOSITORIES:
"""
        for repo in github_data.repositories[:10]:
            github_context += f"- {repo['name']}: {repo['description']} ({repo['language']}) - {repo['stars']} stars\n"

    prompt = f"""
You are an expert Resume Analysis AI. Analyze this resume and extract BOTH technical skills AND interests comprehensively.

RESUME TEXT:
---
{text}
---

{github_context}

Extract and analyze:
1. **TECHNICAL SKILLS**: ALL programming languages, frameworks, libraries, tools, platforms, technologies
2. **TECHNICAL INTERESTS**: Programming domains the person is passionate about
3. **DOMAIN INTERESTS**: Industry sectors they're interested in
4. **PROJECT ANALYSIS**: Analyze projects for complexity, innovation, personal interest
5. **PASSION INDICATORS**: Signs of genuine interest vs academic requirements

Return ONLY valid JSON with this EXACT structure:
{{
    "skills": {{
        "extracted_skills": [
            {{
                "name": "Python",
                "context": "Used Python for backend development in e-commerce project",
                "confidence": 0.95,
                "section_found": "projects"
            }}
        ],
        "skill_categories": {{
            "programming_languages": ["Python", "JavaScript"],
            "frameworks": ["React", "Django"],
            "databases": ["MongoDB", "PostgreSQL"],
            "cloud_platforms": ["AWS", "Azure"],
            "tools": ["Git", "Docker"]
        }},
        "total_skills": 15,
        "skill_density": 0.85
    }},
    "interests": {{
        "technical_interests": [
            {{
                "name": "Web Development",
                "category": "frontend",
                "confidence": 0.9,
                "evidence": ["Built 3 web applications", "React portfolio project"],
                "depth_level": "expert"
            }}
        ],
        "domain_interests": [
            {{
                "name": "Fintech",
                "industry": "financial_services",
                "confidence": 0.8,
                "evidence": ["Payment system project", "Trading bot"],
                "project_count": 2
            }}
        ],
        "project_analysis": [
            {{
                "name": "E-commerce Platform",
                "description": "Full-stack online store with payment integration",
                "technologies": ["React", "Node.js", "MongoDB"],
                "domain": "e_commerce",
                "complexity_score": 0.8,
                "innovation_score": 0.6,
                "is_personal_project": true,
                "github_url": "https://github.com/user/ecommerce"
            }}
        ],
        "passion_indicators": {{
            "personal_projects": 5,
            "open_source_contributions": 2,
            "continuous_learning": ["Completed React course", "AWS certification"],
            "innovation_attempts": ["Novel ML approach", "Creative UI design"],
            "community_engagement": ["Tech blog", "Hackathon participation"]
        }},
        "interest_evolution": {{
            "started_with": ["Basic web development"],
            "progressed_to": ["Full-stack development", "Cloud deployment"],
            "currently_exploring": ["Machine learning", "Blockchain"]
        }}
    }}
}}
"""

    try:
        logger.info("🚀 Making SINGLE Gemini call for resume (skills + interests)...")
        model = genai.GenerativeModel("gemini-2.0-flash")
        response = model.generate_content(prompt)
        result_text = response.text.strip()
        
        # Clean response
        if result_text.startswith("```json"):
            result_text = result_text[7:]
        if result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
        result_text = result_text.strip()
        
        gemini_result = json.loads(result_text)
        
        # 🚀 ENHANCE with ONTOLOGY-based extraction
        logger.info("🔍 Enhancing with ontology-based skill and interest extraction...")
        enhanced_gemini_result = enhance_extraction_with_ontology(gemini_result, text)
        
        # Process SKILLS
        ontology = load_skill_ontology()
        enhanced_skills = []
        skills_by_category = {}
        all_skills = []
        
        skills_data = enhanced_gemini_result.get("skills", {})
        for skill_data in skills_data.get("extracted_skills", []):
            skill_name = skill_data["name"]
            ontology_info = ontology.get(skill_name.lower(), {
                "category": "unknown",
                "aliases": [],
                "related": [],
                "level": "basic"
            })
            
            enhanced_skill = ExtractedSkill(
                name=skill_name,
                category=ontology_info.get("category", "unknown"),
                confidence=skill_data.get("confidence", 0.8),
                context=skill_data.get("context", ""),
                level=ontology_info.get("level", "basic"),
                aliases=ontology_info.get("aliases", []),
                related_skills=ontology_info.get("related", [])
            )
            
            enhanced_skills.append(enhanced_skill)
            all_skills.append(skill_name)
            
            category = enhanced_skill.category
            if category not in skills_by_category:
                skills_by_category[category] = []
            skills_by_category[category].append(enhanced_skill)
        
        skills_result = SkillExtractionResult(
            file_hash="",
            total_skills_found=len(enhanced_skills),
            skills_by_category=skills_by_category,
            all_skills=all_skills,
            skill_density=skills_data.get("skill_density", 0.0),
            extraction_metadata={
                "source_type": "resume",
                "extraction_timestamp": datetime.now().isoformat(),
                "gemini_model": "gemini-2.0-flash",
                "optimization": "combined_extraction"
            },
            extracted_at=datetime.now().isoformat()
        )
        
        # Process INTERESTS
        interests_data = enhanced_gemini_result.get("interests", {})
        technical_interests = [TechnicalInterest(**ti) for ti in interests_data.get("technical_interests", [])]
        domain_interests = [DomainInterest(**di) for di in interests_data.get("domain_interests", [])]
        project_analysis = [ProjectAnalysis(**pa) for pa in interests_data.get("project_analysis", [])]
        
        interests_result = InterestProfile(
            file_hash="",
            technical_interests=technical_interests,
            domain_interests=domain_interests,
            project_analysis=project_analysis,
            github_profile=github_data,
            interest_evolution=interests_data.get("interest_evolution", {}),
            passion_indicators=interests_data.get("passion_indicators", {}),
            extracted_at=datetime.now().isoformat()
        )
        
        logger.info(f"✅ Resume analysis complete: {skills_result.total_skills_found} skills, {len(technical_interests)} tech interests")
        
        return skills_result, interests_result
        
    except Exception as e:
        logger.error(f"Error in combined resume analysis: {e}")
        raise HTTPException(status_code=500, detail=f"Resume analysis failed: {str(e)}")

def extract_skills_fallback(text: str, ontology: dict) -> list:
    """
    Fallback skill extraction using pattern matching if Gemini fails
    """
    common_skills = [
        "Java", "Python", "JavaScript", "React", "Angular", "Node.js", "Spring", "Spring Boot",
        "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Git", "SQL", "MongoDB", "PostgreSQL",
        "Oracle", "MySQL", "REST", "API", "Microservices", "CI/CD", "Jenkins", "Maven", "Gradle",
        "HTML", "CSS", "TypeScript", "Vue.js", "Django", "Flask", "Express", "Ruby", "PHP",
        "C++", "C#", ".NET", "Scala", "Kotlin", "Swift", "iOS", "Android", "Linux", "Windows",
        "Agile", "Scrum", "DevOps", "Machine Learning", "AI", "Data Science", "TensorFlow",
        "PyTorch", "Pandas", "NumPy", "Spark", "Hadoop", "Kafka", "Redis", "ElasticSearch"
    ]
    
    found_skills = []
    text_lower = text.lower()
    
    for skill in common_skills:
        if skill.lower() in text_lower:
            # Find context around the skill
            skill_index = text_lower.find(skill.lower())
            context_start = max(0, skill_index - 50)
            context_end = min(len(text), skill_index + len(skill) + 50)
            context = text[context_start:context_end].replace('\n', ' ').strip()
            found_skills.append((skill, context))
    
    return found_skills[:20]  # Limit to top 20 matches

def analyze_job_complete(text: str) -> tuple[SkillExtractionResult, InterestProfile]:
    """
    🚀 OPTIMIZED: Single Gemini call extracts BOTH skills AND interests from job description
    """
    
    prompt = f"""
You are an expert Job Requirements Analysis AI. Analyze this job description and extract ALL technical skills and company interests.

JOB DESCRIPTION:
---
{text}
---

INSTRUCTIONS:
1. Extract ALL technical skills mentioned (required AND preferred)
2. Include programming languages, frameworks, databases, cloud platforms, tools
3. Extract technical interests and domain areas
4. Be thorough - don't miss any skill mentioned

Return ONLY valid JSON:
{{
    "skills": {{
        "extracted_skills": [
            {{
                "name": "Java",
                "context": "Core programming language for backend",
                "confidence": 0.95
            }},
            {{
                "name": "Spring Boot",
                "context": "Framework for microservices",
                "confidence": 0.9
            }}
        ],
        "skill_categories": {{
            "programming_languages": ["Java", "Python", "JavaScript"],
            "frameworks": ["Spring Boot", "React", "Angular"],
            "databases": ["Oracle", "MongoDB", "PostgreSQL"],
            "cloud_platforms": ["AWS", "Azure", "GCP"],
            "tools": ["Git", "Jenkins", "Docker", "Kubernetes"]
        }},
        "skill_density": 0.85
    }},
    "interests": {{
        "technical_interests": [
            {{
                "name": "Cloud Computing",
                "category": "infrastructure",
                "confidence": 0.9,
                "evidence": ["AWS services", "Microservices architecture"],
                "depth_level": "advanced"
            }},
            {{
                "name": "Financial Technology",
                "category": "domain",
                "confidence": 0.8,
                "evidence": ["Banking solutions", "Payment systems"],
                "depth_level": "expert"
            }}
        ],
        "domain_interests": [
            {{
                "name": "Banking & Finance",
                "industry": "financial_services",
                "confidence": 0.9,
                "evidence": ["Banking domain", "Financial products"],
                "project_count": 0
            }}
        ]
    }}
}}

IMPORTANT: Extract every skill mentioned, even if it appears once. Be comprehensive!
"""

    try:
        logger.info("🚀 Making SINGLE Gemini call for job (skills + interests)...")
        model = genai.GenerativeModel("gemini-2.0-flash")
        response = model.generate_content(prompt)
        result_text = response.text.strip()
        
        logger.info(f"Raw Gemini response: {result_text[:500]}...")
        
        # Clean response
        if result_text.startswith("```json"):
            result_text = result_text[7:]
        if result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
        result_text = result_text.strip()
        
        try:
            gemini_result = json.loads(result_text)
        except json.JSONDecodeError as e:
            logger.error(f"JSON parsing error: {e}")
            logger.error(f"Problematic response: {result_text}")
            # Fallback: create empty structure
            gemini_result = {"skills": {"extracted_skills": [], "skill_categories": {}, "skill_density": 0.0}, "interests": {"technical_interests": [], "domain_interests": []}}
        
        # 🚀 ENHANCE with ONTOLOGY-based extraction
        logger.info("🔍 Enhancing job analysis with ontology-based extraction...")
        enhanced_gemini_result = enhance_extraction_with_ontology(gemini_result, text)
        
        # Process SKILLS with improved extraction
        ontology = load_skill_ontology()
        enhanced_skills = []
        skills_by_category = {}
        all_skills = []
        
        skills_data = enhanced_gemini_result.get("skills", {})
        
        # Process extracted_skills
        for skill_data in skills_data.get("extracted_skills", []):
            skill_name = skill_data.get("name", "")
            if not skill_name:
                continue
                
            ontology_info = ontology.get(skill_name.lower(), {
                "category": "technical",
                "aliases": [],
                "related": [],
                "level": "intermediate"
            })
            
            enhanced_skill = ExtractedSkill(
                name=skill_name,
                category=ontology_info.get("category", "technical"),
                confidence=skill_data.get("confidence", 0.8),
                context=skill_data.get("context", ""),
                level=ontology_info.get("level", "intermediate"),
                aliases=ontology_info.get("aliases", []),
                related_skills=ontology_info.get("related", [])
            )
            
            enhanced_skills.append(enhanced_skill)
            all_skills.append(skill_name)
            
            category = enhanced_skill.category
            if category not in skills_by_category:
                skills_by_category[category] = []
            skills_by_category[category].append(enhanced_skill)
        
        # Also process skill_categories if extracted_skills is empty
        if not enhanced_skills:
            skill_categories = skills_data.get("skill_categories", {})
            for category_name, skill_list in skill_categories.items():
                for skill_name in skill_list:
                    if skill_name and skill_name not in all_skills:
                        ontology_info = ontology.get(skill_name.lower(), {
                            "category": category_name,
                            "aliases": [],
                            "related": [],
                            "level": "intermediate"
                        })
                        
                        enhanced_skill = ExtractedSkill(
                            name=skill_name,
                            category=category_name,
                            confidence=0.8,
                            context=f"Found in {category_name} category",
                            level=ontology_info.get("level", "intermediate"),
                            aliases=ontology_info.get("aliases", []),
                            related_skills=ontology_info.get("related", [])
                        )
                        
                        enhanced_skills.append(enhanced_skill)
                        all_skills.append(skill_name)
                        
                        if category_name not in skills_by_category:
                            skills_by_category[category_name] = []
                        skills_by_category[category_name].append(enhanced_skill)
        
        # Fallback: If still no skills found, do pattern-based extraction
        if not enhanced_skills:
            logger.warning("No skills found via Gemini, attempting fallback extraction...")
            fallback_skills = extract_skills_fallback(text, ontology)
            for skill_name, context in fallback_skills:
                enhanced_skill = ExtractedSkill(
                    name=skill_name,
                    category="technical",
                    confidence=0.7,
                    context=context,
                    level="intermediate",
                    aliases=[],
                    related_skills=[]
                )
                enhanced_skills.append(enhanced_skill)
                all_skills.append(skill_name)
                
                if "technical" not in skills_by_category:
                    skills_by_category["technical"] = []
                skills_by_category["technical"].append(enhanced_skill)
        
        skills_result = SkillExtractionResult(
            file_hash="",
            total_skills_found=len(enhanced_skills),
            skills_by_category=skills_by_category,
            all_skills=all_skills,
            skill_density=skills_data.get("skill_density", len(enhanced_skills) * 0.1),
            extraction_metadata={
                "source_type": "job_description",
                "extraction_timestamp": datetime.now().isoformat(),
                "gemini_model": "gemini-2.0-flash",
                "optimization": "combined_extraction"
            },
            extracted_at=datetime.now().isoformat()
        )
        
        # Process INTERESTS with better error handling
        interests_data = enhanced_gemini_result.get("interests", {})
        technical_interests = []
        domain_interests = []
        
        # Process technical interests
        for ti_data in interests_data.get("technical_interests", []):
            try:
                technical_interests.append(TechnicalInterest(
                    name=ti_data.get("name", ""),
                    category=ti_data.get("category", "general"),
                    confidence=ti_data.get("confidence", 0.7),
                    evidence=ti_data.get("evidence", []),
                    depth_level=ti_data.get("depth_level", "intermediate")
                ))
            except Exception as e:
                logger.warning(f"Error processing technical interest {ti_data}: {e}")
        
        # Process domain interests
        for di_data in interests_data.get("domain_interests", []):
            try:
                domain_interests.append(DomainInterest(
                    name=di_data.get("name", ""),
                    industry=di_data.get("industry", "general"),
                    confidence=di_data.get("confidence", 0.7),
                    evidence=di_data.get("evidence", []),
                    project_count=di_data.get("project_count", 0)
                ))
            except Exception as e:
                logger.warning(f"Error processing domain interest {di_data}: {e}")
        
        # Create minimal project analysis if none provided
        project_analysis = []
        if not interests_data.get("project_analysis"):
            # Create a generic project based on the job description
            project_analysis = [ProjectAnalysis(
                name="Core Platform Development",
                description="Development work as described in job posting",
                technologies=all_skills[:5],  # Use top 5 skills
                domain=domain_interests[0].name if domain_interests else "technology",
                complexity_score=0.7,
                innovation_score=0.6,
                is_personal_project=False,
                github_url=None
            )]
        else:
            for pa_data in interests_data.get("project_analysis", []):
                try:
                    project_analysis.append(ProjectAnalysis(
                        name=pa_data.get("name", "Project"),
                        description=pa_data.get("description", ""),
                        technologies=pa_data.get("technologies", []),
                        domain=pa_data.get("domain", "general"),
                        complexity_score=pa_data.get("complexity_score", 0.5),
                        innovation_score=pa_data.get("innovation_score", 0.5),
                        is_personal_project=pa_data.get("is_personal_project", False),
                        github_url=pa_data.get("github_url")
                    ))
                except Exception as e:
                    logger.warning(f"Error processing project analysis {pa_data}: {e}")
        
        interests_result = InterestProfile(
            file_hash="",
            technical_interests=technical_interests,
            domain_interests=domain_interests,
            project_analysis=project_analysis,
            github_profile=None,
            interest_evolution=interests_data.get("interest_evolution", {}),
            passion_indicators=interests_data.get("passion_indicators", {}),
            extracted_at=datetime.now().isoformat()
        )
        
        logger.info(f"✅ Job analysis complete: {skills_result.total_skills_found} skills, {len(technical_interests)} tech interests, {len(domain_interests)} domain interests")
        
        return skills_result, interests_result
        
    except Exception as e:
        logger.error(f"Error in combined job analysis: {e}")
        raise HTTPException(status_code=500, detail=f"Job analysis failed: {str(e)}")

# ==================== STORAGE FUNCTIONS ====================

def save_student_data(file_hash: str, file_name: str, skills: SkillExtractionResult, interests: InterestProfile, github_username: Optional[str] = None):
    skills_file = STUDENT_DATA_DIR / f"{file_hash}_resume_skills.json"
    with open(skills_file, 'w') as f:
        json.dump({"file_hash": file_hash, "file_name": file_name, "skills": skills.dict(), "stored_at": datetime.now().isoformat()}, f, indent=2)
    
    interests_file = STUDENT_DATA_DIR / f"{file_hash}_resume_interests.json"
    with open(interests_file, 'w') as f:
        json.dump({"file_hash": file_hash, "file_name": file_name, "interests": interests.dict(), "github_username": github_username, "stored_at": datetime.now().isoformat()}, f, indent=2)
    
    if interests.github_profile:
        github_file = STUDENT_DATA_DIR / f"{file_hash}_github_data.json"
        with open(github_file, 'w') as f:
            json.dump({"file_hash": file_hash, "github_data": interests.github_profile.dict(), "stored_at": datetime.now().isoformat()}, f, indent=2)

def load_student_data(file_hash: str) -> Optional[Dict[str, Any]]:
    skills_file = STUDENT_DATA_DIR / f"{file_hash}_resume_skills.json"
    interests_file = STUDENT_DATA_DIR / f"{file_hash}_resume_interests.json"
    
    if not (skills_file.exists() and interests_file.exists()):
        return None
    
    with open(skills_file, 'r') as f:
        skills_data = json.load(f)
    with open(interests_file, 'r') as f:
        interests_data = json.load(f)
    
    return {
        "skills": SkillExtractionResult(**skills_data['skills']),
        "interests": InterestProfile(**interests_data['interests']),
        "github_username": interests_data.get('github_username')
    }

def save_job_data(file_hash: str, file_name: str, skills: SkillExtractionResult, interests: InterestProfile):
    # Save to local files (existing functionality)
    skills_file = JOB_DATA_DIR / f"{file_hash}_job_skills.json"
    with open(skills_file, 'w') as f:
        json.dump({
            "file_hash": file_hash,
            "file_name": file_name,
            "skills": skills.model_dump(),
            "stored_at": datetime.now().isoformat()
        }, f, indent=2)
    
    interests_file = JOB_DATA_DIR / f"{file_hash}_job_interests.json"
    with open(interests_file, 'w') as f:
        json.dump({
            "file_hash": file_hash,
            "file_name": file_name,
            "interests": interests.model_dump(),
            "stored_at": datetime.now().isoformat()
        }, f, indent=2)
    
    # Also save to MongoDB if available
    save_job_data_to_mongo(file_hash, file_name, skills, interests)

def save_job_data_to_mongo(file_hash: str, file_name: str, skills: SkillExtractionResult, interests: InterestProfile):
    """Save job analysis data to MongoDB"""
    if mongo_client is None or db is None:
        logger.warning("MongoDB not available, skipping job data sync")
        return
    
    try:
        jobs_analysis_collection = db["jobsAnalysis"]
        
        # Prepare the document
        job_analysis_doc = {
            "fileHash": file_hash,
            "fileName": file_name,
            "skills": {
                "totalSkillsFound": skills.total_skills_found,
                "skillsByCategory": {k: [skill.model_dump() for skill in v] for k, v in skills.skills_by_category.items()},
                "allSkills": skills.all_skills,
                "skillDensity": skills.skill_density,
                "extractionMetadata": skills.extraction_metadata,
                "extractedAt": skills.extracted_at
            },
            "interests": {
                "technicalInterests": [ti.model_dump() for ti in interests.technical_interests],
                "domainInterests": [di.model_dump() for di in interests.domain_interests],
                "projectAnalysis": [pa.model_dump() for pa in interests.project_analysis],
                "passionIndicators": interests.passion_indicators,
                "interestEvolution": interests.interest_evolution,
                "extractedAt": interests.extracted_at
            },
            "analyzedAt": datetime.now(),
            "updatedAt": datetime.now()
        }
        
        # Upsert the document
        result = jobs_analysis_collection.update_one(
            {"fileHash": file_hash},
            {"$set": job_analysis_doc},
            upsert=True
        )
        
        if result.upserted_id:
            logger.info(f"✅ Job analysis saved to MongoDB: {file_hash}")
        else:
            logger.info(f"✅ Job analysis updated in MongoDB: {file_hash}")
            
    except Exception as e:
        logger.error(f"❌ Error saving job data to MongoDB: {e}")

def load_job_data(file_hash: str) -> Optional[Dict[str, Any]]:
    skills_file = JOB_DATA_DIR / f"{file_hash}_job_skills.json"
    interests_file = JOB_DATA_DIR / f"{file_hash}_job_interests.json"
    
    if not (skills_file.exists() and interests_file.exists()):
        return None
    
    with open(skills_file, 'r') as f:
        skills_data = json.load(f)
    
    with open(interests_file, 'r') as f:
        interests_data = json.load(f)
    
    return {
        "skills": SkillExtractionResult(**skills_data['skills']),
        "interests": InterestProfile(**interests_data['interests'])
    }

# ==================== MATCHING FUNCTIONS ====================

def match_skills_with_ontology(student_skills: SkillExtractionResult, job_skills: SkillExtractionResult) -> SkillMatchResult:
    """Skill matching using ontology"""
    ontology = load_skill_ontology()
    
    student_skill_set = set([skill.lower() for skill in student_skills.all_skills])
    job_skill_set = set([skill.lower() for skill in job_skills.all_skills])
    
    # Expand skills using ontology
    expanded_student_skills = student_skill_set.copy()
    expanded_job_skills = job_skill_set.copy()
    
    for skill in student_skill_set:
        skill_info = ontology.get(skill, {})
        expanded_student_skills.update([s.lower() for s in skill_info.get("related", [])])
        expanded_student_skills.update([s.lower() for s in skill_info.get("aliases", [])])
    
    for skill in job_skill_set:
        skill_info = ontology.get(skill, {})
        expanded_job_skills.update([s.lower() for s in skill_info.get("related", [])])
        expanded_job_skills.update([s.lower() for s in skill_info.get("aliases", [])])
    
    matching_skills = list(expanded_student_skills.intersection(expanded_job_skills))
    missing_skills = list(expanded_job_skills - expanded_student_skills)
    additional_skills = list(expanded_student_skills - expanded_job_skills)
    
    match_percentage = (len(matching_skills) / len(expanded_job_skills)) * 100 if expanded_job_skills else 0
    
    # Skill gap analysis by category
    skill_gap_analysis = {}
    for category in ["programming_language", "frontend_framework", "backend_framework", "database", "cloud_platform"]:
        job_category_skills = [skill.name for skills_list in job_skills.skills_by_category.values() 
                              for skill in skills_list if skill.category == category]
        student_category_skills = [skill.name for skills_list in student_skills.skills_by_category.values() 
                                  for skill in skills_list if skill.category == category]
        
        skill_gap_analysis[category] = {
            "required": job_category_skills,
            "possessed": student_category_skills,
            "gap": list(set(job_category_skills) - set(student_category_skills))
        }
    
    recommendations = []
    if match_percentage < 70:
        recommendations.append("Consider upskilling in missing technical areas")
    for category, data in skill_gap_analysis.items():
        if len(data["possessed"]) > len(data["gap"]):
            recommendations.append(f"Strong in {category}")
    
    return SkillMatchResult(
        resume_hash=student_skills.file_hash,
        job_hash=job_skills.file_hash,
        overall_skill_match=round(match_percentage, 2),
        matching_skills=matching_skills,
        missing_skills=missing_skills,
        additional_skills=additional_skills,
        skill_gap_analysis=skill_gap_analysis,
        recommendations=recommendations[:3],
        match_timestamp=datetime.now().isoformat()
    )

def match_interests(student_interests: InterestProfile, job_interests: InterestProfile) -> InterestMatchResult:
    """Interest matching"""
    # Technical interest matching
    student_tech = {interest.name.lower(): interest for interest in student_interests.technical_interests}
    job_tech = {interest.name.lower(): interest for interest in job_interests.technical_interests}
    
    tech_matches = []
    for job_interest_name, job_interest in job_tech.items():
        for student_interest_name, student_interest in student_tech.items():
            if job_interest_name in student_interest_name or student_interest_name in job_interest_name:
                tech_matches.append({
                    "interest": student_interest.name,
                    "confidence": student_interest.confidence,
                    "depth": student_interest.depth_level
                })
    
    # Domain interest matching
    student_domain = {interest.name.lower(): interest for interest in student_interests.domain_interests}
    job_domain = {interest.name.lower(): interest for interest in job_interests.domain_interests}
    
    domain_matches = []
    for job_interest_name, job_interest in job_domain.items():
        for student_interest_name, student_interest in student_domain.items():
            if job_interest_name in student_interest_name or student_interest_name in job_interest_name:
                domain_matches.append({
                    "interest": student_interest.name,
                    "confidence": student_interest.confidence,
                    "project_count": student_interest.project_count
                })
    
    # Calculate scores
    tech_match_score = len(tech_matches) / max(len(job_tech), 1) * 100
    domain_match_score = len(domain_matches) / max(len(job_domain), 1) * 100
    overall_match = (tech_match_score + domain_match_score) / 2
    
    # Passion alignment (based on personal projects and GitHub activity)
    passion_score = 0
    if student_interests.github_profile:
        passion_score += min(student_interests.github_profile.total_repos * 5, 50)
        passion_score += min(student_interests.github_profile.total_stars * 2, 30)
    
    personal_projects = student_interests.passion_indicators.get("personal_projects", 0)
    if isinstance(personal_projects, int):
        passion_score += min(personal_projects * 10, 20)
    
    passion_alignment = min(passion_score, 100)
    
    recommendations = []
    if overall_match < 60:
        recommendations.append("Explore projects aligned with job domain")
    for match in tech_matches[:2]:
        recommendations.append(f"Strong technical interest match in {match['interest']}")
    for match in domain_matches[:2]:
        recommendations.append(f"Domain expertise in {match['interest']}")
    
    return InterestMatchResult(
        resume_hash=student_interests.file_hash,
        job_hash=job_interests.file_hash,
        overall_interest_match=round(overall_match, 2),
        technical_interest_match=round(tech_match_score, 2),
        domain_interest_match=round(domain_match_score, 2),
        passion_alignment=round(passion_alignment, 2),
        growth_potential=75.0,
        cultural_fit=70.0,
        detailed_analysis={
            "technical_matches": tech_matches,
            "domain_matches": domain_matches,
            "github_activity": {
                "has_github": student_interests.github_profile is not None,
                "total_repos": student_interests.github_profile.total_repos if student_interests.github_profile else 0,
                "languages": list(student_interests.github_profile.languages.keys()) if student_interests.github_profile else []
            }
        },
        recommendations=recommendations[:4],
        match_timestamp=datetime.now().isoformat()
    )

# ==================== API ENDPOINTS ====================

@app.get("/")
async def root():
    return {
        "message": "🚀 Optimized Unified Skill, Interest & Semantic Analysis API",
        "version": "5.0.0",
        "optimization": "Only 2 Gemini calls total (50% fewer API calls)",
        "features": [
            "✅ Single Gemini call per document (skills + interests together)",
            "✅ Semantic matching with OpenAI embeddings",
            "✅ Unified scoring: Skills (50%) + Interests (15%) + Semantic (35%)",
            "✅ Hash-based caching system",
            "✅ GitHub profile integration"
        ],
        "api_calls": {
            "resume_analysis": "1 Gemini call (skills + interests)",
            "job_analysis": "1 Gemini call (skills + interests)",
            "total_per_match": "2 Gemini calls + 2 OpenAI embedding calls"
        },
        "endpoints": {
            "analyze_student": "/analyze-student-resume",
            "analyze_job": "/analyze-job-description",
            "unified_match": "/unified-match (main endpoint)",
            "individual_matches": ["/match-skills-with-ontology", "/match-interests"]
        }
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "gemini_configured": True,
        "openai_configured": True,
        "optimization_level": "2_llm_calls_only",
        "directories_ready": all([
            BASE_DIR.exists(),
            STUDENT_DATA_DIR.exists(),
            JOB_DATA_DIR.exists(),
            VECTOR_DB_DIR.exists(),
            UNIFIED_MATCHES_DIR.exists()
        ])
    }

@app.post("/analyze-student-resume", response_model=ComprehensiveProfile)
async def analyze_student_resume(
    resume_file: UploadFile = File(...),
    github_username: Optional[str] = Form(None)
):
    """
    🚀 OPTIMIZED: Single Gemini call extracts both skills AND interests
    """
    if not resume_file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files supported")
    
    try:
        pdf_content = await resume_file.read()
        file_hash = generate_file_hash(pdf_content)
        
        existing_data = load_student_data(file_hash)
        if existing_data:
            logger.info(f"✅ Using cached data for {resume_file.filename}")
            return ComprehensiveProfile(
                file_hash=file_hash,
                file_name=resume_file.filename,
                skills=existing_data["skills"],
                interests=existing_data["interests"],
                github_username=existing_data.get("github_username"),
                analysis_timestamp=datetime.now().isoformat()
            )
        
        text = extract_text_from_pdf(pdf_content)
        
        if not github_username:
            github_username = extract_github_username_from_resume(text)
        
        github_data = None
        if github_username:
            logger.info(f"🔍 Fetching GitHub: {github_username}")
            github_data = await fetch_github_profile(github_username)
        
        # 🚀 SINGLE Gemini call for BOTH skills and interests
        skills_result, interests_result = analyze_resume_complete(text, github_data)
        skills_result.file_hash = file_hash
        interests_result.file_hash = file_hash
        
        # Generate and save vector embedding (with error handling)
        safe_generate_and_save_embedding(file_hash, text, "resume")
        
        save_student_data(file_hash, resume_file.filename, skills_result, interests_result, github_username)
        
        logger.info(f"✅ Complete resume analysis: {skills_result.total_skills_found} skills, {len(interests_result.technical_interests)} interests")
        
        return ComprehensiveProfile(
            file_hash=file_hash,
            file_name=resume_file.filename,
            skills=skills_result,
            interests=interests_result,
            github_username=github_username,
            analysis_timestamp=datetime.now().isoformat()
        )
        
    except Exception as e:
        logger.error(f"❌ Error analyzing resume: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/update-student-skills")
async def update_student_skills(
    student_id: str = Form(...),
    resume_file: UploadFile = File(...),
    github_username: Optional[str] = Form(None)
):
    """
    Update student skills in MongoDB by analyzing resume and overwriting existing skills
    Also sets student as unverified when data changes
    """
    if not students_collection:
        raise HTTPException(status_code=500, detail="MongoDB not connected")
    
    if not resume_file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files supported")
    
    try:
        # Check if student exists
        try:
            student = students_collection.find_one({"firebaseUid": student_id})
            if not student:
                raise HTTPException(status_code=404, detail="Student not found")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid student ID: {str(e)}")
        
        pdf_content = await resume_file.read()
        file_hash = generate_file_hash(pdf_content)
        
        text = extract_text_from_pdf(pdf_content)
        
        if not github_username:
            github_username = extract_github_username_from_resume(text)
        
        github_data = None
        if github_username:
            logger.info(f"🔍 Fetching GitHub: {github_username}")
            github_data = await fetch_github_profile(github_username)
        
        # Analyze resume for skills and interests
        skills_result, interests_result = analyze_resume_complete(text, github_data)
        skills_result.file_hash = file_hash
        interests_result.file_hash = file_hash
        
        # Generate and save vector embedding (with error handling)
        safe_generate_and_save_embedding(file_hash, text, "resume")
        
        save_student_data(file_hash, resume_file.filename, skills_result, interests_result, github_username)
        
        # Prepare MongoDB update data
        resume_analysis = {
            "fileHash": file_hash,
            "skills": {
                "totalSkillsFound": skills_result.total_skills_found,
                "skillsByCategory": {
                    category: [
                        {
                            "name": skill.name,
                            "category": skill.category,
                            "confidence": skill.confidence,
                            "context": skill.context,
                            "level": skill.level,
                            "aliases": skill.aliases,
                            "related_skills": skill.related_skills
                        } for skill in skills
                    ] for category, skills in skills_result.skills_by_category.items()
                },
                "allSkills": skills_result.all_skills,
                "skillDensity": skills_result.skill_density,
                "extractedAt": datetime.now()
            },
            "interests": {
                "technicalInterests": [
                    {
                        "name": ti.name,
                        "category": ti.category,
                        "confidence": ti.confidence,
                        "evidence": ti.evidence,
                        "depthLevel": ti.depth_level
                    } for ti in interests_result.technical_interests
                ],
                "domainInterests": [
                    {
                        "name": di.name,
                        "industry": di.industry,
                        "confidence": di.confidence,
                        "evidence": di.evidence,
                        "projectCount": di.project_count
                    } for di in interests_result.domain_interests
                ],
                "projectAnalysis": [
                    {
                        "name": pa.name,
                        "description": pa.description,
                        "technologies": pa.technologies,
                        "domain": pa.domain,
                        "complexityScore": pa.complexity_score,
                        "innovationScore": pa.innovation_score,
                        "isPersonalProject": pa.is_personal_project,
                        "githubUrl": pa.github_url
                    } for pa in interests_result.project_analysis
                ]
            },
            "analyzedAt": datetime.now()
        }
        
        # Add GitHub profile if available
        if github_data:
            resume_analysis["githubProfile"] = {
                "username": github_data.username,
                "profileUrl": github_data.profile_url,
                "repositories": github_data.repositories,
                "totalRepos": github_data.total_repos,
                "totalStars": github_data.total_stars,
                "totalForks": github_data.total_forks,
                "languages": github_data.languages,
                "topics": github_data.topics,
                "bio": github_data.bio,
                "updatedAt": datetime.now()
            }
        
        # Update student document in MongoDB
        update_data = {
            "$set": {
                "resumeAnalysis": resume_analysis,
                "verified": False,  # Set as unverified
                "pendingVerification": False,
                "rejected": False,
                "verificationRequestedAt": None,
                "rejectionReason": None,
                "rejectedAt": None
            }
        }
        
        # Add GitHub username if provided
        if github_username:
            update_data["$set"]["githubId"] = github_username
        
        result = students_collection.update_one(
            {"firebaseUid": student_id}, 
            update_data
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Student not found")
        
        logger.info(f"✅ Student {student_id} skills updated and set as unverified")
        
        return {
            "message": "Student skills updated successfully",
            "student_id": student_id,
            "file_hash": file_hash,
            "skills_found": skills_result.total_skills_found,
            "interests_found": len(interests_result.technical_interests),
            "verification_status": "unverified",
            "analysis_timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error updating student skills: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze-job-description")
async def analyze_job_description(
    job_file: Optional[UploadFile] = File(None),
    job_title: Optional[str] = Form(None),
    company_name: Optional[str] = Form(None),
    job_description: Optional[str] = Form(None)
):
    """
    🚀 OPTIMIZED: Single Gemini call extracts both skills AND interests
    Accepts PDF file OR JSON data (job_title + job_description)
    """
    try:
        if job_file:
            if not job_file.filename.lower().endswith('.pdf'):
                raise HTTPException(status_code=400, detail="Only PDF files supported")
            
            pdf_content = await job_file.read()
            job_text = extract_text_from_pdf(pdf_content)
            file_hash = generate_file_hash(pdf_content)
            file_name = job_file.filename
            
        elif job_title and job_description:
            job_text = f"Job Title: {job_title}\n\n"
            if company_name:
                job_text += f"Company: {company_name}\n\n"
            job_text += f"Job Description:\n{job_description}"
            
            file_hash = generate_text_hash(job_text)
            file_name = f"{job_title}_{company_name or 'Unknown'}.txt"
        else:
            raise HTTPException(status_code=400, detail="Provide PDF file OR (job_title + job_description)")
        
        existing_data = load_job_data(file_hash)
        if existing_data:
            logger.info(f"✅ Using cached job data for {file_name}")
            return {
                "file_hash": file_hash,
                "file_name": file_name,
                "skills": existing_data["skills"],
                "interests": existing_data["interests"],
                "analysis_timestamp": datetime.now().isoformat(),
                "input_type": "pdf" if job_file else "json"
            }
        
        # 🚀 SINGLE Gemini call for BOTH skills and interests
        skills_result, interests_result = analyze_job_complete(job_text)
        skills_result.file_hash = file_hash
        interests_result.file_hash = file_hash
        
        # Generate and save vector embedding (with error handling)
        safe_generate_and_save_embedding(file_hash, job_text, "job")
        
        save_job_data(file_hash, file_name, skills_result, interests_result)
        
        logger.info(f"✅ Complete job analysis: {skills_result.total_skills_found} skills, {len(interests_result.technical_interests)} interests")
        
        return {
            "file_hash": file_hash,
            "file_name": file_name,
            "skills": skills_result,
            "interests": interests_result,
            "analysis_timestamp": datetime.now().isoformat(),
            "input_type": "pdf" if job_file else "json"
        }
        
    except Exception as e:
        logger.error(f"❌ Error analyzing job: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/unified-match", response_model=UnifiedMatchResult)
async def unified_match(
    student_hash: str = Form(...),
    job_hash: str = Form(...)
):
    """
    🎯 UNIFIED MATCHING: Combines Skills (50%) + Interests (15%) + Semantic (35%)
    NO additional LLM calls - uses cached data only
    """
    try:
        # Load cached data
        student_data = load_student_data(student_hash)
        job_data = load_job_data(job_hash)
        
        if not student_data or not job_data:
            raise HTTPException(status_code=404, detail="Student or job data not found. Analyze documents first.")
        
        # 1. SKILL MATCHING (50% weight)
        logger.info("🔧 Computing Skill Match...")
        skill_match = match_skills_with_ontology(student_data["skills"], job_data["skills"])
        skill_score = skill_match.overall_skill_match
        
        # 2. INTEREST MATCHING (15% weight)
        logger.info("❤️ Computing Interest Match...")
        interest_match = match_interests(student_data["interests"], job_data["interests"])
        interest_score = interest_match.overall_interest_match
        
        # 3. SEMANTIC MATCHING (35% weight)
        logger.info("🧠 Computing Semantic Match...")
        
        resume_vector_data = load_vector_embedding(student_hash, "resume")
        job_vector_data = load_vector_embedding(job_hash, "job")
        
        if not resume_vector_data or not job_vector_data:
            raise HTTPException(status_code=400, detail="Vectors not found. Ensure documents were analyzed with vector generation.")
        
        semantic_score = calculate_semantic_match(resume_vector_data.vector, job_vector_data.vector)
        
        # 4. CALCULATE FINAL WEIGHTED SCORE
        weightage = {
            "skill": 0.50,
            "interest": 0.15,
            "semantic": 0.35
        }
        
        final_score = (
            skill_score * weightage["skill"] +
            interest_score * weightage["interest"] +
            semantic_score * weightage["semantic"]
        )
        
        # Determine match quality
        if final_score >= 80:
            match_quality = "Excellent Match 🌟"
        elif final_score >= 65:
            match_quality = "Good Match ✅"
        elif final_score >= 50:
            match_quality = "Fair Match ⚠️"
        else:
            match_quality = "Poor Match ❌"
        
        # Generate recommendations
        recommendations = []
        if skill_score < 70:
            recommendations.append(f"❗ Skill gap detected ({len(skill_match.missing_skills)} missing skills). Consider upskilling.")
        if interest_score < 60:
            recommendations.append("💡 Build projects aligned with the job's domain to show interest.")
        if semantic_score < 70:
            recommendations.append("📝 Tailor resume wording to match job description context better.")
        if final_score >= 80:
            recommendations.append("🎉 Excellent match! Strong candidate for this position.")
        
        result = UnifiedMatchResult(
            resume_hash=student_hash,
            job_hash=job_hash,
            final_score=round(final_score, 2),
            skill_score=skill_score,
            interest_score=interest_score,
            semantic_score=semantic_score,
            weightage=weightage,
            detailed_breakdown={
                "skill_details": {
                    "matching_skills": skill_match.matching_skills[:10],
                    "missing_skills": skill_match.missing_skills[:10],
                    "skill_gap_by_category": skill_match.skill_gap_analysis
                },
                "interest_details": {
                    "technical_match": interest_match.technical_interest_match,
                    "domain_match": interest_match.domain_interest_match,
                    "passion_alignment": interest_match.passion_alignment
                },
                "semantic_details": {
                    "cosine_similarity": round(semantic_score / 100, 4),
                    "interpretation": "Higher score means better contextual alignment between resume and job description"
                }
            },
            overall_recommendations=recommendations,
            match_quality=match_quality,
            match_timestamp=datetime.now().isoformat()
        )
        
        # Save unified match result
        match_file = UNIFIED_MATCHES_DIR / f"{student_hash}_{job_hash}_unified_match.json"
        with open(match_file, 'w') as f:
            json.dump(result.dict(), f, indent=2)
        
        logger.info(f"✅ Unified Matching Complete: Final Score = {final_score}% ({match_quality})")
        return result
        
    except Exception as e:
        logger.error(f"❌ Error in unified matching: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/match-skills-with-ontology", response_model=SkillMatchResult)
async def match_skills_endpoint(
    student_hash: str = Form(...),
    job_hash: str = Form(...)
):
    """Individual skill matching (uses cached data, no LLM calls)"""
    try:
        student_data = load_student_data(student_hash)
        job_data = load_job_data(job_hash)
        
        if not student_data or not job_data:
            raise HTTPException(status_code=404, detail="Data not found. Analyze documents first.")
        
        match_result = match_skills_with_ontology(student_data["skills"], job_data["skills"])
        
        match_file = SKILL_MATCHES_DIR / f"{student_hash}_{job_hash}_skill_match.json"
        with open(match_file, 'w') as f:
            json.dump(match_result.dict(), f, indent=2)
        
        logger.info(f"✅ Skill match: {match_result.overall_skill_match}%")
        return match_result
        
    except Exception as e:
        logger.error(f"❌ Error matching skills: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/match-interests", response_model=InterestMatchResult)
async def match_interests_endpoint(
    student_hash: str = Form(...),
    job_hash: str = Form(...)
):
    """Individual interest matching (uses cached data, no LLM calls)"""
    try:
        student_data = load_student_data(student_hash)
        job_data = load_job_data(job_hash)
        
        if not student_data or not job_data:
            raise HTTPException(status_code=404, detail="Data not found. Analyze documents first.")
        
        match_result = match_interests(student_data["interests"], job_data["interests"])
        
        match_file = INTEREST_MATCHES_DIR / f"{student_hash}_{job_hash}_interest_match.json"
        with open(match_file, 'w') as f:
            json.dump(match_result.dict(), f, indent=2)
        
        logger.info(f"✅ Interest match: {match_result.overall_interest_match}%")
        return match_result
        
    except Exception as e:
        logger.error(f"❌ Error matching interests: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/cached-data")
async def get_cached_data():
    """Summary of all cached data"""
    student_files = list(STUDENT_DATA_DIR.glob("*_resume_skills.json"))
    job_files = list(JOB_DATA_DIR.glob("*_job_skills.json"))
    vector_files = list(VECTOR_DB_DIR.glob("*.json"))
    unified_matches = list(UNIFIED_MATCHES_DIR.glob("*.json"))
    
    return {
        "summary": {
            "students_analyzed": len(student_files),
            "jobs_analyzed": len(job_files),
            "vectors_stored": len(vector_files),
            "unified_matches": len(unified_matches)
        },
        "optimization": {
            "api_calls_saved": f"{len(student_files) + len(job_files)} Gemini calls saved by caching",
            "total_gemini_calls_made": (len(student_files) + len(job_files))
        },
        "storage_paths": {
            "student_data": str(STUDENT_DATA_DIR),
            "job_data": str(JOB_DATA_DIR),
            "vector_db": str(VECTOR_DB_DIR),
            "unified_matches": str(UNIFIED_MATCHES_DIR)
        }
    }

@app.delete("/clear-all-cache")
async def clear_all_cache():
    """Clear all cached data"""
    try:
        cleared = 0
        
        for dir_path in [STUDENT_DATA_DIR, JOB_DATA_DIR, SKILL_MATCHES_DIR, 
                         INTEREST_MATCHES_DIR, VECTOR_DB_DIR, UNIFIED_MATCHES_DIR]:
            for file_path in dir_path.glob("*.json"):
                file_path.unlink()
                cleared += 1
        
        logger.info(f"🗑️ Cache cleared: {cleared} files deleted")
        return {"message": "All cache cleared successfully", "cleared_files": cleared}
    except Exception as e:
        logger.error(f"❌ Error clearing cache: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/debug/student/{firebase_uid}")
async def debug_student_data(firebase_uid: str):
    """Debug endpoint to check what's stored in MongoDB for a student"""
    if not students_collection:
        raise HTTPException(status_code=500, detail="MongoDB not connected")
    
    try:
        student = students_collection.find_one({"firebaseUid": firebase_uid})
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        
        # Convert ObjectId to string for JSON serialization
        if "_id" in student:
            student["_id"] = str(student["_id"])
        
        return {
            "student_found": True,
            "firebase_uid": firebase_uid,
            "resume_analysis_exists": "resumeAnalysis" in student,
            "resume_skills_count": len(student.get("resumeSkills", [])),
            "resume_interests_count": len(student.get("resumeInterests", [])),
            "student_data": student
        }
    except Exception as e:
        return {"error": str(e), "mongodb_connected": students_collection is not None}

@app.get("/debug/local-files")
async def debug_local_files():
    """Debug endpoint to check what files are stored locally"""
    try:
        student_files = list(STUDENT_DATA_DIR.glob("*_resume_skills.json"))
        
        files_info = []
        for file_path in student_files:
            with open(file_path, 'r') as f:
                data = json.load(f)
                files_info.append({
                    "file_name": data.get("file_name"),
                    "file_hash": data.get("file_hash"),
                    "skills_count": data.get("skills", {}).get("total_skills_found", 0),
                    "file_path": str(file_path)
                })
        
        return {
            "total_files": len(files_info),
            "files": files_info,
            "storage_path": str(STUDENT_DATA_DIR)
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/ontologies")
async def get_ontologies():
    """Get both skill and interest ontologies"""
    skill_ontology = load_skill_ontology()
    interest_ontology = load_interest_ontology()
    
    return {
        "skill_ontology": {
            "total_skills": len(skill_ontology),
            "categories": list(set([info["category"] for info in skill_ontology.values()])),
            "ontology": skill_ontology
        },
        "interest_ontology": {
            "technical_categories": len(interest_ontology.get("technical_interests", {})),
            "domain_categories": len(interest_ontology.get("domain_interests", {})),
            "ontology": interest_ontology
        }
    }

@app.post("/sync-job-to-mongo/{job_id}")
async def sync_job_to_mongo(job_id: str, file_hash: str = None):
    """Sync job analysis data to MongoDB and update the job document"""
    if mongo_client is None or db is None:
        return {"error": "MongoDB not connected"}
    
    try:
        jobs_collection = db["jobs"]
        jobs_analysis_collection = db["jobsAnalysis"]
        
        # If file_hash provided, find analysis data
        if file_hash:
            analysis_data = jobs_analysis_collection.find_one({"fileHash": file_hash})
            if not analysis_data:
                return {"error": "Job analysis data not found for file hash"}
        else:
            # Find analysis data by job ID or most recent for this job
            analysis_data = jobs_analysis_collection.find_one(
                {}, sort=[("analyzedAt", -1)]
            )
            if not analysis_data:
                return {"error": "No job analysis data found"}
        
        # Update the job document with analysis results
        from bson import ObjectId
        job_update = {
            "jobAnalysis": {
                "fileHash": analysis_data["fileHash"],
                "skills": analysis_data["skills"],
                "interests": analysis_data["interests"],
                "analyzedAt": analysis_data["analyzedAt"]
            },
            "skillsRequired": analysis_data["skills"]["allSkills"],
            "interestsRequired": [ti["name"] for ti in analysis_data["interests"]["technicalInterests"]]
        }
        
        result = jobs_collection.update_one(
            {"_id": ObjectId(job_id)},
            {"$set": job_update}
        )
        
        if result.matched_count > 0:
            return {
                "success": True,
                "message": f"Updated job {job_id} with analysis data",
                "skills_synced": len(analysis_data["skills"]["allSkills"]),
                "interests_synced": len(analysis_data["interests"]["technicalInterests"]),
                "file_hash": analysis_data["fileHash"]
            }
        else:
            return {"error": "Job not found in MongoDB"}
            
    except Exception as e:
        logger.error(f"Error syncing job analysis to MongoDB: {e}")
        return {"error": str(e)}

@app.post("/sync-local-to-mongo/{student_id}")
async def sync_local_to_mongo(student_id: str):
    """Sync local analysis data to MongoDB for a student"""
    if students_collection is None:
        return {"error": "MongoDB not connected"}
    
    try:
        # Find the most recent local analysis
        latest_skills_file = None
        latest_interests_file = None
        
        for skills_file in STUDENT_DATA_DIR.glob("*_resume_skills.json"):
            if not latest_skills_file or skills_file.stat().st_mtime > latest_skills_file.stat().st_mtime:
                latest_skills_file = skills_file
        
        for interests_file in STUDENT_DATA_DIR.glob("*_resume_interests.json"):
            if not latest_interests_file or interests_file.stat().st_mtime > latest_interests_file.stat().st_mtime:
                latest_interests_file = interests_file
        
        if not latest_skills_file or not latest_interests_file:
            return {"error": "No local analysis files found"}
        
        # Load the data
        with open(latest_skills_file, 'r') as f:
            skills_data = json.load(f)
        
        with open(latest_interests_file, 'r') as f:
            interests_data = json.load(f)
        
        # Update MongoDB
        resume_analysis = {
            "fileHash": skills_data.get("file_hash"),
            "skills": {
                "totalSkillsFound": skills_data.get("total_skills_found", 0),
                "skillsByCategory": skills_data.get("skills_by_category", {}),
                "allSkills": skills_data.get("all_skills", []),
                "skillDensity": skills_data.get("skill_density", 0),
                "extractedAt": datetime.now()
            },
            "interests": interests_data,
            "analyzedAt": datetime.now()
        }
        
        result = students_collection.update_one(
            {"firebaseUid": student_id},
            {
                "$set": {
                    "resumeAnalysis": resume_analysis,
                    "resumeSkills": skills_data.get("all_skills", [])
                }
            }
        )
        
        if result.matched_count > 0:
            return {
                "success": True,
                "message": f"Updated student {student_id} with local analysis data",
                "skills_synced": len(skills_data.get("all_skills", [])),
                "file_hash": skills_data.get("file_hash")
            }
        else:
            return {"error": "Student not found in MongoDB"}
            
    except Exception as e:
        logger.error(f"Error syncing local data to MongoDB: {e}")
        return {"error": str(e)}

@app.post("/update-job-skills")
async def update_job_skills(
    job_id: str = Form(...),
    job_file: Optional[UploadFile] = File(None),
    job_title: Optional[str] = Form(None),
    company_name: Optional[str] = Form(None),
    job_description: Optional[str] = Form(None)
):
    """
    Update job skills in MongoDB by analyzing job description and overwriting existing skills
    """
    if db is None:
        raise HTTPException(status_code=500, detail="MongoDB not connected")
    
    jobs_collection = db.jobs
    
    try:
        # Check if job exists
        try:
            from bson import ObjectId
            job = jobs_collection.find_one({"_id": ObjectId(job_id)})
            if not job:
                raise HTTPException(status_code=404, detail="Job not found")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid job ID: {str(e)}")
        
        # Determine input method and extract text
        if job_file:
            if not job_file.filename.lower().endswith('.pdf'):
                raise HTTPException(status_code=400, detail="Only PDF files supported")
            
            pdf_content = await job_file.read()
            file_hash = generate_file_hash(pdf_content)
            job_text = extract_text_from_pdf(pdf_content)
            file_name = job_file.filename
            
        elif job_title and job_description:
            job_text = f"Job Title: {job_title}\n\n"
            if company_name:
                job_text += f"Company: {company_name}\n\n"
            job_text += f"Job Description:\n{job_description}"
            
            file_hash = generate_text_hash(job_text)
            file_name = f"{job_title}_{company_name or 'Unknown'}.txt"
        else:
            raise HTTPException(status_code=400, detail="Provide PDF file OR (job_title + job_description)")
        
        # Analyze job description for skills and interests
        skills_result, interests_result = analyze_job_complete(job_text)
        skills_result.file_hash = file_hash
        interests_result.file_hash = file_hash
        
        # Generate and save vector embedding
        logger.info("📊 Generating vector embedding...")
        vector = get_embedding_vector(job_text)
        if vector:
            save_vector_embedding(file_hash, vector, job_text, "job")
            logger.info("✅ Vector saved")
        
        save_job_data(file_hash, file_name, skills_result, interests_result)
        
        # Prepare MongoDB update data
        job_analysis = {
            "fileHash": file_hash,
            "skills": {
                "totalSkillsFound": skills_result.total_skills_found,
                "skillsByCategory": {
                    category: [
                        {
                            "name": skill.name,
                            "category": skill.category,
                            "confidence": skill.confidence,
                            "context": skill.context,
                            "level": skill.level,
                            "aliases": skill.aliases,
                            "related_skills": skill.related_skills
                        } for skill in skills
                    ] for category, skills in skills_result.skills_by_category.items()
                },
                "allSkills": skills_result.all_skills,
                "skillDensity": skills_result.skill_density,
                "extractedAt": datetime.now()
            },
            "interests": {
                "technicalInterests": [
                    {
                        "name": ti.name,
                        "category": ti.category,
                        "confidence": ti.confidence,
                        "evidence": ti.evidence,
                        "depthLevel": ti.depth_level
                    } for ti in interests_result.technical_interests
                ],
                "domainInterests": [
                    {
                        "name": di.name,
                        "industry": di.industry,
                        "confidence": di.confidence,
                        "evidence": di.evidence,
                        "projectCount": di.project_count
                    } for di in interests_result.domain_interests
                ],
                "projectAnalysis": [
                    {
                        "name": pa.name,
                        "description": pa.description,
                        "technologies": pa.technologies,
                        "domain": pa.domain,
                        "complexityScore": pa.complexity_score,
                        "innovationScore": pa.innovation_score,
                        "isPersonalProject": pa.is_personal_project,
                        "githubUrl": pa.github_url
                    } for pa in interests_result.project_analysis
                ]
            },
            "analyzedAt": datetime.now()
        }
        
        # Update job document in MongoDB
        update_data = {
            "$set": {
                "jobAnalysis": job_analysis,
                "skillsRequired": skills_result.all_skills,
                "interestsRequired": [ti.name for ti in interests_result.technical_interests]
            }
        }
        
        result = jobs_collection.update_one(
            {"_id": ObjectId(job_id)}, 
            update_data
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Job not found")
        
        logger.info(f"✅ Job {job_id} skills updated successfully")
        
        return {
            "message": "Job skills updated successfully",
            "job_id": job_id,
            "file_hash": file_hash,
            "skills_found": skills_result.total_skills_found,
            "interests_found": len(interests_result.technical_interests),
            "analysis_timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error updating job skills: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/debug/job/{job_id}")
async def debug_job_data(job_id: str):
    """
    Debug endpoint to check job data in MongoDB
    """
    if db is None:
        raise HTTPException(status_code=500, detail="MongoDB not connected")
    
    try:
        from bson import ObjectId
        jobs_collection = db.jobs
        job = jobs_collection.find_one({"_id": ObjectId(job_id)})
        
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # Convert ObjectId to string for JSON serialization
        job["_id"] = str(job["_id"])
        if "recruiter" in job:
            job["recruiter"] = str(job["recruiter"])
        
        return {
            "message": "Job data from MongoDB",
            "job": job
        }
        
    except Exception as e:
        logger.error(f"❌ Error getting job data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    save_ontologies()
    logger.info("🚀 Starting Optimized Unified Matching API (2 LLM calls only)")
    uvicorn.run(app, host="0.0.0.0", port=8001)