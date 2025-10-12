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
genai.configure(api_key="")
openai_client = OpenAI(api_key="")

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

def get_embedding_vector(text: str) -> List[float]:
    """Generate OpenAI embedding vector for semantic matching"""
    embedding_model = "text-embedding-3-small"
    
    try:
        response = openai_client.embeddings.create(
            model=embedding_model,
            input=text
        )
        return response.data[0].embedding
    except Exception as e:
        logger.error(f"Error generating embedding: {e}")
        return []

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
        
        # Process SKILLS
        ontology = load_skill_ontology()
        enhanced_skills = []
        skills_by_category = {}
        all_skills = []
        
        skills_data = gemini_result.get("skills", {})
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
        interests_data = gemini_result.get("interests", {})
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

def analyze_job_complete(text: str) -> tuple[SkillExtractionResult, InterestProfile]:
    """
    🚀 OPTIMIZED: Single Gemini call extracts BOTH skills AND interests from job description
    """
    
    prompt = f"""
You are an expert Job Requirements Analysis AI. Analyze this job description and extract BOTH required skills AND company interests comprehensively.

JOB DESCRIPTION:
---
{text}
---

Extract and analyze:
1. **TECHNICAL SKILLS**: ALL required/preferred programming languages, frameworks, tools, platforms
2. **TECHNICAL INTERESTS**: Technical domains/areas the company focuses on
3. **DOMAIN INTERESTS**: Industry/business domains the company operates in
4. **COMPANY CULTURE**: Innovation focus, growth opportunities, team dynamics
5. **PROJECT TYPES**: Types of projects and challenges mentioned

Return ONLY valid JSON with this EXACT structure:
{{
    "skills": {{
        "extracted_skills": [
            {{
                "name": "Python",
                "context": "Required for backend API development",
                "confidence": 0.95,
                "section_found": "requirements"
            }}
        ],
        "skill_categories": {{
            "programming_languages": ["Python", "JavaScript"],
            "frameworks": ["React", "Django"],
            "databases": ["MongoDB", "PostgreSQL"],
            "cloud_platforms": ["AWS", "Azure"],
            "tools": ["Git", "Docker"]
        }},
        "total_skills": 12,
        "skill_density": 0.90
    }},
    "interests": {{
        "technical_interests": [
            {{
                "name": "Machine Learning",
                "category": "ai_ml",
                "confidence": 0.9,
                "evidence": ["Building ML models", "Data science team"],
                "depth_level": "expert"
            }}
        ],
        "domain_interests": [
            {{
                "name": "Fintech",
                "industry": "financial_services",
                "confidence": 0.8,
                "evidence": ["Payment processing", "Financial analytics"],
                "project_count": 0
            }}
        ],
        "project_analysis": [
            {{
                "name": "Core Platform",
                "description": "Building scalable payment infrastructure",
                "technologies": ["Python", "AWS", "Kubernetes"],
                "domain": "fintech",
                "complexity_score": 0.9,
                "innovation_score": 0.7,
                "is_personal_project": false,
                "github_url": null
            }}
        ],
        "passion_indicators": {{
            "innovation_focus": ["Cutting-edge technology", "Research-driven"],
            "growth_opportunities": ["Career advancement", "Learning budget"],
            "team_culture": ["Collaborative", "Agile environment"],
            "impact_potential": ["Scale", "Global reach"]
        }},
        "interest_evolution": {{
            "company_stage": "Growth",
            "technology_stack": ["Modern", "Cloud-native"],
            "future_direction": ["AI integration", "International expansion"]
        }}
    }}
}}
"""

    try:
        logger.info("🚀 Making SINGLE Gemini call for job (skills + interests)...")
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
        
        # Process SKILLS
        ontology = load_skill_ontology()
        enhanced_skills = []
        skills_by_category = {}
        all_skills = []
        
        skills_data = gemini_result.get("skills", {})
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
                "source_type": "job_description",
                "extraction_timestamp": datetime.now().isoformat(),
                "gemini_model": "gemini-2.0-flash",
                "optimization": "combined_extraction"
            },
            extracted_at=datetime.now().isoformat()
        )
        
        # Process INTERESTS
        interests_data = gemini_result.get("interests", {})
        technical_interests = [TechnicalInterest(**ti) for ti in interests_data.get("technical_interests", [])]
        domain_interests = [DomainInterest(**di) for di in interests_data.get("domain_interests", [])]
        project_analysis = [ProjectAnalysis(**pa) for pa in interests_data.get("project_analysis", [])]
        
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
        
        logger.info(f"✅ Job analysis complete: {skills_result.total_skills_found} skills, {len(technical_interests)} tech interests")
        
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
    skills_file = JOB_DATA_DIR / f"{file_hash}_job_skills.json"
    with open(skills_file, 'w') as f:
        json.dump({
            "file_hash": file_hash,
            "file_name": file_name,
            "skills": skills.dict(),
            "stored_at": datetime.now().isoformat()
        }, f, indent=2)
    
    interests_file = JOB_DATA_DIR / f"{file_hash}_job_interests.json"
    with open(interests_file, 'w') as f:
        json.dump({
            "file_hash": file_hash,
            "file_name": file_name,
            "interests": interests.dict(),
            "stored_at": datetime.now().isoformat()
        }, f, indent=2)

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
        
        # Generate and save vector embedding
        logger.info("📊 Generating vector embedding...")
        vector = get_embedding_vector(text)
        if vector:
            save_vector_embedding(file_hash, vector, text, "resume")
            logger.info("✅ Vector saved")
        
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
        
        # Generate and save vector embedding
        logger.info("📊 Generating job vector...")
        vector = get_embedding_vector(job_text)
        if vector:
            save_vector_embedding(file_hash, vector, job_text, "job")
            logger.info("✅ Job vector saved")
        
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

if __name__ == "__main__":
    import uvicorn
    save_ontologies()
    logger.info("🚀 Starting Optimized Unified Matching API (2 LLM calls only)")
    uvicorn.run(app, host="0.0.0.0", port=8003)