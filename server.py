from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict
import google.generativeai as genai
import json
import re
import os
from pypdf import PdfReader
from io import BytesIO
import spacy
import logging
logging.basicConfig(level=logging.DEBUG)

# Initialize FastAPI
app = FastAPI(title="Resume Screening API", version="1.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini API
genai.configure(api_key="AIzaSyDbmSZbfEZ0lOy6MeCHO9St1B7QZX002cE")

# Load spaCy model (you'll need to install: python -m spacy download en_core_web_sm)
try:
    nlp = spacy.load("en_core_web_sm")
except:
    print("⚠️ Warning: spaCy model not loaded. Name/College extraction may not work.")
    nlp = None

# ==================== PYDANTIC MODELS ====================

class JobDescriptionInput(BaseModel):
    job_title: str
    job_description: str
    company_name: Optional[str] = None

class JobRequirements(BaseModel):
    job_title: str
    mandatory_skills: List[str]
    important_skills: List[str]
    nice_to_have_skills: List[str]
    summary: Optional[str] = None

class ResumeData(BaseModel):
    name: str
    email: str
    phone: str
    college: str
    skills: str
    projects: str
    experience: str
    achievements: str
    certifications: str

class ProjectInfo(BaseModel):
    name: Optional[str] = ""
    description: Optional[str] = ""
    technologies_used: Optional[str] = ""

class StructuredSkills(BaseModel):
    technical_skills: List[str]
    tools: List[str]
    soft_skills: List[str]
    projects: List[ProjectInfo]

class MatchResult(BaseModel):
    match_score: int
    summary: str
    strengths: List[str]
    gaps: List[str]
    reasoning: List[str]

class StudentMatchResponse(BaseModel):
    student_info: ResumeData
    structured_skills: StructuredSkills
    match_result: MatchResult

# ==================== SKILL ONTOLOGY ====================

SKILL_ONTOLOGY = {
    "mern stack": ["mongodb", "express", "react", "node.js"],
    "mern": ["mongodb", "express", "react", "node.js"],
    "mean stack": ["mongodb", "express", "angular", "node.js"],
    "lamp stack": ["linux", "apache", "mysql", "php"],
    "sql": ["postgresql", "mysql", "sqlite", "sql server"],
    "cloud services": ["firebase", "aws", "gcp", "azure", "cloudinary"],
    "machine learning": ["tensorflow", "pytorch", "scikit-learn", "keras"],
    "ml": ["tensorflow", "pytorch", "scikit-learn", "keras"],
    "frontend": ["html", "css", "javascript", "react", "vue", "angular"],
    "backend": ["node.js", "express", "django", "flask", "spring boot"],
    "devops": ["docker", "kubernetes", "jenkins", "ci/cd", "terraform"],
    "data science": ["pandas", "numpy", "matplotlib", "jupyter", "tableau"]
}

# ==================== UTILITY FUNCTIONS ====================

def extract_text_from_pdf(pdf_file: bytes) -> str:
    """Extract text from PDF bytes"""
    try:
        reader = PdfReader(BytesIO(pdf_file))
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")

def extract_email(text: str) -> str:
    """Extract email from text"""
    match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
    return match.group(0) if match else ""

def extract_phone(text: str) -> str:
    """Extract phone number from text"""
    match = re.search(r'(\+?\d[\d\s\-\(\)]{8,}\d)', text)
    return match.group(0).strip() if match else ""

def extract_name(text: str) -> str:
    """Extract name using spaCy NER"""
    if not nlp:
        # Fallback: take first line as name
        lines = text.strip().split('\n')
        return lines[0].strip() if lines else ""
    
    doc = nlp(text[:500])  # Only process first 500 chars for efficiency
    for ent in doc.ents:
        if ent.label_ == "PERSON":
            return ent.text
    
    # Fallback
    lines = text.strip().split('\n')
    return lines[0].strip() if lines else ""

def extract_college(text: str) -> str:
    """Extract college/university name"""
    if not nlp:
        # Fallback regex
        pattern = r'(.*?(?:university|college|institute|iit|nit).*?)(?:\n|$)'
        match = re.search(pattern, text, re.IGNORECASE)
        return match.group(1).strip() if match else ""
    
    doc = nlp(text)
    for ent in doc.ents:
        if ent.label_ in ["ORG", "FACILITY"]:
            text_lower = ent.text.lower()
            if any(keyword in text_lower for keyword in ["college", "university", "institute", "iit", "nit"]):
                return ent.text
    return ""

def extract_section(text: str, section_name: str) -> str:
    """Extract text under section headers"""
    # Try multiple patterns
    patterns = [
        rf"{section_name}\s*[:\-]?\s*\n(.+?)(?=\n[A-Z][A-Za-z\s]*[:\-]|\Z)",
        rf"{section_name}(.+?)(?=\n(?:EDUCATION|EXPERIENCE|PROJECTS|SKILLS|ACHIEVEMENTS|CERTIFICATIONS|CONTACT)|\Z)",
    ]
    
    for pattern in patterns:
        match = re.search(pattern, text, re.DOTALL | re.IGNORECASE)
        if match:
            return match.group(1).strip()
    return ""

# ==================== GEMINI API FUNCTIONS ====================

def analyze_job_description(job_title: str, job_description: str) -> JobRequirements:
    """
    Analyze job description using Gemini API to extract required skills
    """
    prompt = f"""
You are an expert HR analyst. Analyze the following job description and extract the required skills.

Job Title: {job_title}

Job Description:
{job_description}

Categorize skills into three tiers:
1. **Mandatory Skills**: Must-have technical skills explicitly required or heavily emphasized
2. **Important Skills**: Skills that are valuable and mentioned but not absolutely required
3. **Nice-to-Have Skills**: Bonus skills, emerging technologies, or preferred qualifications

Return ONLY a valid JSON object with this exact structure:
{{
    "job_title": "{job_title}",
    "mandatory_skills": ["skill1", "skill2"],
    "important_skills": ["skill1", "skill2"],
    "nice_to_have_skills": ["skill1", "skill2"],
    "summary": "Brief 1-2 sentence summary of the ideal candidate"
}}
"""

    try:
        model = genai.GenerativeModel("gemini-2.0-flash")
        response = model.generate_content(prompt)
        result_text = getattr(response, "text", None)
        if not result_text and hasattr(response, "candidates"):
            result_text = response.candidates[0].content.parts[0].text

        print("🔍 Gemini raw output:", result_text)
        
        # Extract JSON from response (might be wrapped in markdown code blocks)
        result_text = result_text.strip()
        if result_text.startswith("```json"):
            result_text = result_text[7:]
        if result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
        result_text = result_text.strip()
        
        result = json.loads(result_text)

        # ✅ Handle list or dict
        if isinstance(result, list):
            result = result[0]

        return JobRequirements(**result)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing job description: {str(e)}")

def structure_resume_skills(full_resume_text: str) -> StructuredSkills:
    """
    Extract and structure skills from FULL resume text using Gemini API
    Now receives the complete resume text for better context
    """
    prompt = f"""
You are an expert AI Talent Analyst. Analyze this COMPLETE resume and extract ALL relevant information.

From the resume, extract:
1. **technical_skills**: List ALL programming languages, frameworks, databases, technical concepts (e.g., Python, React, PostgreSQL, Machine Learning, OOP)
2. **tools**: List specific software, platforms, IDEs, cloud services, development tools (e.g., Git, Docker, VS Code, AWS, Firebase)
3. **soft_skills**: Infer interpersonal skills from project descriptions, experience, and achievements (e.g., "teamwork", "leadership", "communication", "problem-solving")
4. **projects**: Extract ALL projects with their details

Be thorough - extract every skill mentioned anywhere in the resume (skills section, projects, experience, achievements, certifications).

Return ONLY valid JSON with this exact structure:
{{
    "technical_skills": ["Python", "React", "Node.js", "MongoDB"],
    "tools": ["Git", "Docker", "VS Code", "Postman"],
    "soft_skills": ["teamwork", "problem-solving", "leadership"],
    "projects": [
        {{
            "name": "Project Name",
            "description": "Brief description of what the project does",
            "technologies_used": "React, Node.js, MongoDB, Express"
        }}
    ]
}}

COMPLETE RESUME TEXT:
---
{full_resume_text}
---
"""

    try:
        model = genai.GenerativeModel("gemini-2.0-flash")
        response = model.generate_content(prompt)
        result_text = response.text
        
        # Extract JSON from response (might be wrapped in markdown code blocks)
        result_text = result_text.strip()
        if result_text.startswith("```json"):
            result_text = result_text[7:]
        if result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
        result_text = result_text.strip()
        
        result = json.loads(result_text)
        
        # Handle if result is a list (take first item)
        if isinstance(result, list):
            result = result[0]
        
        # Clean project data - ensure all fields are strings, not None
        if "projects" in result and result["projects"]:
            cleaned_projects = []
            for project in result["projects"]:
                cleaned_project = {}
                cleaned_project["name"] = project.get("name", "") or ""
                cleaned_project["description"] = project.get("description", "") or ""
                cleaned_project["technologies_used"] = project.get("technologies_used", "") or ""
                cleaned_projects.append(cleaned_project)
            result["projects"] = cleaned_projects
        
        return StructuredSkills(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error structuring resume: {str(e)}")

# ==================== MATCHING ENGINE ====================

def calculate_match_score(structured_skills: StructuredSkills, job_requirements: JobRequirements) -> MatchResult:
    """
    Calculate compatibility score without using LLM
    """
    score = 0
    max_score = 0
    reasoning = []
    strengths = []
    gaps = []

    # Consolidate student skills
    student_skills = [s.lower() for s in structured_skills.technical_skills]
    student_tools = [t.lower() for t in structured_skills.tools]
    all_student_abilities = set(student_skills + student_tools)

    # Expand using ontology
    expanded_abilities = all_student_abilities.copy()
    for ability in all_student_abilities:
        if ability in SKILL_ONTOLOGY:
            expanded_abilities.update(SKILL_ONTOLOGY[ability])

    # Scoring: Mandatory Skills (6 points each)
    for skill in job_requirements.mandatory_skills:
        skill_lower = skill.lower()
        max_score += 6
        if skill_lower in expanded_abilities:
            score += 6
            strengths.append(skill)
            reasoning.append(f"✅ Matched mandatory skill: {skill}")
        else:
            gaps.append(skill)
            reasoning.append(f"❌ Missing mandatory skill: {skill}")

    # Important Skills (3 points each)
    for skill in job_requirements.important_skills:
        skill_lower = skill.lower()
        max_score += 3
        if skill_lower in expanded_abilities:
            score += 3
            strengths.append(skill)
            reasoning.append(f"✔️ Matched important skill: {skill}")
        else:
            gaps.append(skill)
            reasoning.append(f"➖ Missing important skill: {skill}")

    # Nice-to-Have Skills (1 point each)
    for skill in job_requirements.nice_to_have_skills:
        skill_lower = skill.lower()
        max_score += 1
        if skill_lower in expanded_abilities:
            score += 1
            strengths.append(skill)
            reasoning.append(f"⭐ Matched bonus skill: {skill}")

    # Calculate final score
    final_score = round((score / max_score) * 100) if max_score > 0 else 0

    # Generate summary
    if final_score >= 75:
        summary = f"Strong candidate with {final_score}% match. Meets most requirements."
    elif final_score >= 50:
        summary = f"Potential fit with {final_score}% match. Some skill gaps identified."
    else:
        summary = f"Poor fit with {final_score}% match. Missing critical skills."

    return MatchResult(
        match_score=final_score,
        summary=summary,
        strengths=list(set(strengths)),
        gaps=list(set(gaps)),
        reasoning=reasoning
    )

# ==================== API ENDPOINTS ====================

@app.get("/")
async def root():
    return {
        "message": "Resume Screening API",
        "version": "1.0.0",
        "endpoints": {
            "POST /analyze-job": "Analyze job description and extract requirements",
            "POST /upload-resume": "Upload resume and match against job requirements",
            "GET /health": "Health check"
        }
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "gemini_configured": bool(genai.get_default_generative_model())}

@app.post("/parse-resume")
async def parse_resume(resume_file: UploadFile = File(...)):
    """
    Parse resume and extract student info and skills using Gemini AI
    Student uploads resume → This endpoint extracts their information and skills
    """
    try:
        # Read PDF
        pdf_content = await resume_file.read()
        full_text = extract_text_from_pdf(pdf_content)
        
        # Extract basic info
        resume_data = ResumeData(
            name=extract_name(full_text),
            email=extract_email(full_text),
            phone=extract_phone(full_text),
            college=extract_college(full_text),
            skills=extract_section(full_text, "Skills"),
            projects=extract_section(full_text, "Projects"),
            experience=extract_section(full_text, "Experience"),
            achievements=extract_section(full_text, "Achievements"),
            certifications=extract_section(full_text, "Certifications")
        )
        
        # Structure skills using Gemini - PASS FULL TEXT for better context
        structured_skills = structure_resume_skills(full_text)
        
        return {
            "student_info": resume_data,
            "structured_skills": structured_skills
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze-job", response_model=JobRequirements)
async def analyze_job(job_input: JobDescriptionInput):
    """
    Analyze job description and extract skill requirements
    Company posts a job → This endpoint extracts required skills
    """
    try:
        requirements = analyze_job_description(job_input.job_title, job_input.job_description)
        return requirements
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/upload-resume", response_model=StudentMatchResponse)
async def upload_resume(
    job_requirements: str = Form(...),  # Form field containing JSON string
    resume_file: UploadFile = File(...)  # File upload
):
    """
    Student uploads resume → Extract skills → Calculate match score
    
    Args:
        job_requirements: JSON string of the job requirements (from /analyze-job)
        resume_file: PDF file of student's resume
    """
    try:
        # Parse job requirements
        job_req = JobRequirements(**json.loads(job_requirements))
        
        # Read PDF
        pdf_content = await resume_file.read()
        full_text = extract_text_from_pdf(pdf_content)
        
        # Extract basic info
        resume_data = ResumeData(
            name=extract_name(full_text),
            email=extract_email(full_text),
            phone=extract_phone(full_text),
            college=extract_college(full_text),
            skills=extract_section(full_text, "Skills"),
            projects=extract_section(full_text, "Projects"),
            experience=extract_section(full_text, "Experience"),
            achievements=extract_section(full_text, "Achievements"),
            certifications=extract_section(full_text, "Certifications")
        )
        
        # Structure skills using Gemini - PASS FULL TEXT for better context
        structured_skills = structure_resume_skills(full_text)
        
        # Calculate match score
        match_result = calculate_match_score(structured_skills, job_req)
        
        return StudentMatchResponse(
            student_info=resume_data,
            structured_skills=structured_skills,
            match_result=match_result
        )
        
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid job_requirements JSON")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/batch-screen-resumes")
async def batch_screen_resumes(
    job_requirements: str = Form(...),
    resume_files: List[UploadFile] = File(...)
):
    """
    Screen multiple resumes at once
    Returns list of matches sorted by score
    """
    try:
        job_req = JobRequirements(**json.loads(job_requirements))
        results = []
        
        for resume_file in resume_files:
            try:
                pdf_content = await resume_file.read()
                full_text = extract_text_from_pdf(pdf_content)
                
                resume_data = ResumeData(
                    name=extract_name(full_text),
                    email=extract_email(full_text),
                    phone=extract_phone(full_text),
                    college=extract_college(full_text),
                    skills=extract_section(full_text, "Skills"),
                    projects=extract_section(full_text, "Projects"),
                    experience=extract_section(full_text, "Experience"),
                    achievements=extract_section(full_text, "Achievements"),
                    certifications=extract_section(full_text, "Certifications")
                )
                
                # Structure skills using Gemini - PASS FULL TEXT for better context
                structured_skills = structure_resume_skills(full_text)
                match_result = calculate_match_score(structured_skills, job_req)
                
                results.append({
                    "filename": resume_file.filename,
                    "student_name": resume_data.name,
                    "email": resume_data.email,
                    "match_score": match_result.match_score,
                    "summary": match_result.summary,
                    "full_details": StudentMatchResponse(
                        student_info=resume_data,
                        structured_skills=structured_skills,
                        match_result=match_result
                    )
                })
            except Exception as e:
                results.append({
                    "filename": resume_file.filename,
                    "error": str(e),
                    "match_score": 0
                })
        
        # Sort by score
        results.sort(key=lambda x: x.get("match_score", 0), reverse=True)
        return {"total_resumes": len(results), "results": results}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)