"""
Resume Screening System - Backend API
Flask + ML for intelligent resume analysis and screening
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import numpy as np
import os
import json
import re
import hashlib
import secrets
from datetime import datetime, timedelta
from functools import wraps
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.naive_bayes import MultinomialNB
import nltk
try:
    from PyPDF2 import PdfReader
except:
    PdfReader = None
try:
    import pdfplumber
except:
    pdfplumber = None
try:
    from pypdf import PdfReader as PyPdfReader
except:
    PyPdfReader = None
try:
    import chardet
except:
    chardet = None
try:
    from pdf2image import convert_from_bytes
    import pytesseract
    HAS_OCR = True
except:
    HAS_OCR = False
import warnings
warnings.filterwarnings('ignore')

nltk.download('punkt', quiet=True)
nltk.download('stopwords', quiet=True)

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

DB_PATH = os.path.join(os.path.dirname(__file__), 'resume_screening.db')
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models')
os.makedirs(MODEL_PATH, exist_ok=True)

# ─── Database ─────────────────────────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()

    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'recruiter',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS resumes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        candidate_name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        skills TEXT,
        experience TEXT,
        education TEXT,
        job_title TEXT,
        resume_text TEXT,
        matched_score REAL,
        job_match_percentage REAL,
        recommended INTEGER DEFAULT 1,
        model_used TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS job_postings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_title TEXT NOT NULL,
        job_description TEXT NOT NULL,
        required_skills TEXT,
        experience_required TEXT,
        education_required TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS analytics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        total_resumes INTEGER,
        screened_resumes INTEGER,
        matched_percentage REAL,
        avg_score REAL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    conn.commit()

    c.execute("SELECT COUNT(*) FROM job_postings")
    if c.fetchone()[0] == 0:
        seed_resume_data(conn)

    conn.close()

# ─── Auth Helpers ──────────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256((salt + password).encode()).hexdigest()
    return f"{salt}:{hashed}"

def verify_password(password: str, stored: str) -> bool:
    try:
        salt, hashed = stored.split(":", 1)
        return hashlib.sha256((salt + password).encode()).hexdigest() == hashed
    except:
        return False

def create_session_token(user_id: int) -> str:
    conn = get_db()
    token = secrets.token_hex(32)
    expires = (datetime.utcnow() + timedelta(days=7)).isoformat()
    conn.execute(
        "INSERT INTO sessions (user_id, token, expires_at) VALUES (?,?,?)",
        (user_id, token, expires)
    )
    conn.commit()
    conn.close()
    return token

def get_user_from_token(token: str):
    conn = get_db()
    row = conn.execute(
        """SELECT u.* FROM users u
           JOIN sessions s ON s.user_id = u.id
           WHERE s.token = ? AND s.expires_at > ?""",
        (token, datetime.utcnow().isoformat())
    ).fetchone()
    conn.close()
    return dict(row) if row else None

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get("Authorization", "").replace("Bearer ", "")
        if not token:
            return jsonify({"success": False, "error": "Authentication required"}), 401
        user = get_user_from_token(token)
        if not user:
            return jsonify({"success": False, "error": "Invalid or expired token"}), 401
        request.current_user = user
        return f(*args, **kwargs)
    return decorated

# ─── Seed Data ────────────────────────────────────────────────────────────────

def seed_resume_data(conn):
    np.random.seed(42)
    c = conn.cursor()

    jobs = [
        {
            'title': 'Senior Python Developer',
            'description': 'We are looking for a senior Python developer with expertise in Flask, Django, and REST APIs. Must have 5+ years of experience in backend development.',
            'skills': ['Python', 'Flask', 'Django', 'SQL', 'Docker', 'Git', 'AWS']
        },
        {
            'title': 'Full Stack JavaScript Developer',
            'description': 'Join our team as a Full Stack JS developer. Experience with React, Node.js, and modern web technologies required. 3+ years experience.',
            'skills': ['JavaScript', 'React', 'Node.js', 'SQL', 'MongoDB', 'HTML', 'CSS']
        },
        {
            'title': 'Machine Learning Engineer',
            'description': 'Build ML models and pipelines. Required: Python, scikit-learn, TensorFlow, Data Analysis. 4+ years in ML engineering.',
            'skills': ['Python', 'Machine Learning', 'TensorFlow', 'scikit-learn', 'SQL', 'Data Analysis']
        },
        {
            'title': 'DevOps Engineer',
            'description': 'Manage cloud infrastructure and CI/CD pipelines. Must have Docker, Kubernetes, and cloud platform experience.',
            'skills': ['Docker', 'Kubernetes', 'AWS', 'Linux', 'Git', 'CI/CD', 'Python']
        },
        {
            'title': 'Data Analyst',
            'description': 'Analyze data and create insightful reports. Skills needed: Excel, SQL, Power BI, Python. 2+ years in analytics.',
            'skills': ['SQL', 'Python', 'Excel', 'Power BI', 'Data Analysis', 'Tableau']
        }
    ]

    resume_templates = [
        {
            'name': 'Arun Kumar', 'email': 'arun.kumar@email.com', 'phone': '9876543210',
            'skills': ['Python', 'Flask', 'Django', 'SQL', 'Docker'],
            'text': 'ARUN KUMAR\n9876543210 | arun.kumar@email.com\n\nSenior Python Developer with 6 years experience in Flask, Django, REST APIs, Docker, AWS.'
        },
        {
            'name': 'Priya Sharma', 'email': 'priya.sharma@email.com', 'phone': '8765432109',
            'skills': ['JavaScript', 'React', 'Node.js', 'SQL', 'HTML'],
            'text': 'PRIYA SHARMA\n8765432109 | priya.sharma@email.com\n\nFull Stack Developer 5 years React, Node.js, MongoDB, PostgreSQL, Git.'
        },
        {
            'name': 'Rajesh Singh', 'email': 'rajesh.singh@email.com', 'phone': '7654321098',
            'skills': ['Python', 'Machine Learning', 'TensorFlow', 'scikit-learn', 'Data Analysis'],
            'text': 'RAJESH SINGH\n7654321098 | rajesh.singh@email.com\n\nML Engineer 4 years TensorFlow, scikit-learn, pandas, NumPy, Deep Learning.'
        },
        {
            'name': 'Neha Patel', 'email': 'neha.patel@email.com', 'phone': '6543210987',
            'skills': ['Docker', 'Kubernetes', 'AWS', 'Linux', 'CI/CD'],
            'text': 'NEHA PATEL\n6543210987 | neha.patel@email.com\n\nDevOps Engineer 5 years Docker, Kubernetes, AWS, Jenkins, Linux.'
        },
        {
            'name': 'Vikram Reddy', 'email': 'vikram.reddy@email.com', 'phone': '5432109876',
            'skills': ['SQL', 'Python', 'Excel', 'Power BI', 'Data Analysis'],
            'text': 'VIKRAM REDDY\n5432109876 | vikram.reddy@email.com\n\nData Analyst 4 years SQL, Power BI, Tableau, Python, Excel.'
        },
    ]

    for job in jobs:
        c.execute(
            'INSERT INTO job_postings (job_title, job_description, required_skills, experience_required) VALUES (?,?,?,?)',
            (job['title'], job['description'], json.dumps(job['skills']), '3+ years')
        )

    for resume in resume_templates:
        c.execute(
            '''INSERT INTO resumes (candidate_name, email, phone, skills, resume_text,
               matched_score, job_match_percentage, recommended, model_used)
               VALUES (?,?,?,?,?,?,?,?,?)''',
            (resume['name'], resume['email'], resume['phone'], json.dumps(resume['skills']),
             resume['text'], np.random.uniform(60, 95), np.random.uniform(60, 95),
             1 if np.random.random() > 0.3 else 0, 'tfidf_hybrid')
        )

    conn.commit()

# ─── PDF / Text Helpers ───────────────────────────────────────────────────────

def is_garbage_text(text):
    if not text or len(text) < 10:
        return True
    special_chars = sum(1 for c in text if ord(c) > 127)
    if len(text) > 0 and special_chars / len(text) > 0.3:
        return True
    common_words = ['experience', 'skills', 'education', 'python', 'java', 'email']
    return sum(1 for w in common_words if w in text.lower()) == 0 and special_chars > 5

def extract_text_from_pdf(file_obj):
    file_obj.seek(0)
    text = ""
    if pdfplumber:
        try:
            with pdfplumber.open(file_obj) as pdf:
                for page in pdf.pages:
                    t = page.extract_text()
                    if t:
                        text += t + "\n"
            if text and not is_garbage_text(text):
                return text.strip()
        except:
            pass
    if PyPdfReader:
        try:
            file_obj.seek(0)
            pdf = PyPdfReader(file_obj)
            text = "".join(p.extract_text() or "" for p in pdf.pages)
            if text and not is_garbage_text(text):
                return text.strip()
        except:
            pass
    if PdfReader:
        try:
            file_obj.seek(0)
            pdf = PdfReader(file_obj)
            text = "".join(p.extract_text() or "" for p in pdf.pages)
            if text:
                return text.strip()
        except:
            pass
    raise ValueError("Could not extract text from PDF.")

def clean_extracted_text(text):
    text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]', '', text)
    text = re.sub(r'\s+', ' ', text)
    text = text.replace('\ufffd', '')
    return text.strip()

def extract_skills(text):
    common_skills = [
        'python', 'java', 'javascript', 'sql', 'react', 'angular', 'vue',
        'aws', 'azure', 'docker', 'kubernetes', 'machine learning', 'deep learning',
        'nlp', 'data analysis', 'excel', 'power bi', 'tableau', 'git', 'agile',
        'scrum', 'html', 'css', 'node.js', 'django', 'flask', 'spring boot',
        'tensorflow', 'scikit-learn', 'pandas', 'numpy', 'mongodb', 'postgresql',
        'linux', 'ci/cd', 'rest api', 'graphql', 'typescript'
    ]
    text_lower = text.lower()
    return [s for s in common_skills if s in text_lower]

def calculate_match_score(resume_text, job_description, job_skills):
    resume_lower = resume_text.lower()
    resume_skills = extract_skills(resume_text)
    if job_skills:
        job_skills_list = [s.lower() for s in job_skills]
        matches = len(set(resume_skills) & set(job_skills_list))
        skill_score = (matches / len(job_skills_list)) * 100
    else:
        skill_score = 0
    vectorizer = TfidfVectorizer(max_features=100, stop_words='english')
    try:
        tfidf_matrix = vectorizer.fit_transform([job_description.lower(), resume_lower])
        similarity = (tfidf_matrix[0] * tfidf_matrix[1].T).data
        tfidf_score = float(similarity[0]) * 100 if len(similarity) > 0 else 0
    except:
        tfidf_score = 0
    return min(100, (skill_score * 0.6) + (tfidf_score * 0.4))

# ─── Auth Routes ──────────────────────────────────────────────────────────────

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    data      = request.get_json() or {}
    full_name = (data.get('full_name') or '').strip()
    email     = (data.get('email') or '').strip().lower()
    password  = data.get('password', '')
    role      = data.get('role', 'recruiter')

    if not full_name or not email or not password:
        return jsonify({'success': False, 'error': 'All fields are required'}), 400
    if len(password) < 6:
        return jsonify({'success': False, 'error': 'Password must be at least 6 characters'}), 400

    conn = get_db()
    if conn.execute('SELECT id FROM users WHERE email = ?', (email,)).fetchone():
        conn.close()
        return jsonify({'success': False, 'error': 'Email already registered'}), 409

    conn.execute(
        'INSERT INTO users (full_name, email, password_hash, role) VALUES (?,?,?,?)',
        (full_name, email, hash_password(password), role)
    )
    conn.commit()
    user_id = conn.execute('SELECT last_insert_rowid()').fetchone()[0]
    conn.close()

    token = create_session_token(user_id)
    return jsonify({
        'success': True,
        'token': token,
        'user': {'id': user_id, 'full_name': full_name, 'email': email, 'role': role}
    }), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    data     = request.get_json() or {}
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'success': False, 'error': 'Email and password are required'}), 400

    conn = get_db()
    user = conn.execute('SELECT * FROM users WHERE email = ?', (email,)).fetchone()
    conn.close()

    if not user or not verify_password(password, user['password_hash']):
        return jsonify({'success': False, 'error': 'Invalid email or password'}), 401

    token = create_session_token(user['id'])
    return jsonify({
        'success': True,
        'token': token,
        'user': {'id': user['id'], 'full_name': user['full_name'],
                 'email': user['email'], 'role': user['role']}
    })


@app.route('/api/auth/logout', methods=['POST'])
@token_required
def logout():
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    conn = get_db()
    conn.execute('DELETE FROM sessions WHERE token = ?', (token,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Logged out successfully'})


@app.route('/api/auth/me', methods=['GET'])
@token_required
def me():
    u = request.current_user
    return jsonify({'success': True, 'user': {
        'id': u['id'], 'full_name': u['full_name'],
        'email': u['email'], 'role': u['role']
    }})

# ─── Resume Routes ────────────────────────────────────────────────────────────

@app.route('/api/upload-resume', methods=['POST'])
def upload_resume():
    try:
        resume_text = ""
        candidate_name = ""
        email = ""
        phone = ""

        if 'file' in request.files:
            file = request.files['file']
            if not file.filename.endswith('.pdf'):
                return jsonify({'success': False, 'error': 'Only PDF files supported'}), 400
            try:
                resume_text = clean_extracted_text(extract_text_from_pdf(file))
            except Exception as e:
                return jsonify({'success': False, 'error': f'Error reading PDF: {str(e)}'}), 400
            candidate_name = request.form.get('candidate_name', 'Unknown')
            email          = request.form.get('email', '')
            phone          = request.form.get('phone', '')
            job_id         = int(request.form.get('job_id', 1))
        else:
            data           = request.get_json() or {}
            resume_text    = data.get('resume_text', '')
            candidate_name = data.get('candidate_name', '')
            email          = data.get('email', '')
            phone          = data.get('phone', '')
            job_id         = data.get('job_id', 1)

        if not resume_text:
            return jsonify({'success': False, 'error': 'No resume content provided'}), 400

        conn = get_db()
        job  = conn.execute('SELECT * FROM job_postings WHERE id = ?', (job_id,)).fetchone()
        if not job:
            conn.close()
            return jsonify({'success': False, 'error': 'Job posting not found'}), 404

        skills      = extract_skills(resume_text)
        match_score = calculate_match_score(
            resume_text, job['job_description'],
            json.loads(job['required_skills']) if job['required_skills'] else []
        )
        recommended = 1 if match_score > 30 else 0

        conn.execute(
            '''INSERT INTO resumes (candidate_name, email, phone, skills, resume_text,
               matched_score, job_match_percentage, recommended, model_used)
               VALUES (?,?,?,?,?,?,?,?,?)''',
            (candidate_name, email, phone, json.dumps(skills), resume_text,
             match_score, match_score, recommended, 'hybrid_tfidf')
        )
        conn.commit()
        resume_id = conn.execute('SELECT last_insert_rowid()').fetchone()[0]
        conn.close()

        return jsonify({
            'success': True,
            'resume_id': resume_id,
            'candidate_name': candidate_name,
            'match_score': round(match_score, 2),
            'skills_found': skills,
            'recommended': recommended == 1,
            'message': f'Resume analyzed successfully! Match score: {match_score:.2f}%'
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/resumes', methods=['GET'])
def get_resumes():
    try:
        conn    = get_db()
        resumes = [dict(r) for r in conn.execute('SELECT * FROM resumes ORDER BY created_at DESC').fetchall()]
        conn.close()
        for r in resumes:
            if r['skills']:
                r['skills'] = json.loads(r['skills'])
        return jsonify({'success': True, 'resumes': resumes})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/resumes/<int:resume_id>', methods=['GET'])
def get_resume(resume_id):
    try:
        conn   = get_db()
        resume = conn.execute('SELECT * FROM resumes WHERE id = ?', (resume_id,)).fetchone()
        conn.close()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        r = dict(resume)
        if r['skills']:
            r['skills'] = json.loads(r['skills'])
        return jsonify({'success': True, 'resume': r})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/job-postings', methods=['GET'])
def get_job_postings():
    try:
        conn = get_db()
        jobs = [dict(r) for r in conn.execute('SELECT * FROM job_postings ORDER BY created_at DESC').fetchall()]
        conn.close()
        for j in jobs:
            if j['required_skills']:
                j['required_skills'] = json.loads(j['required_skills'])
        return jsonify({'success': True, 'job_postings': jobs})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/job-postings', methods=['POST'])
def create_job_posting():
    try:
        data = request.get_json() or {}
        conn = get_db()
        conn.execute(
            '''INSERT INTO job_postings (job_title, job_description, required_skills,
               experience_required, education_required) VALUES (?,?,?,?,?)''',
            (data.get('job_title', ''), data.get('job_description', ''),
             json.dumps(data.get('required_skills', [])),
             data.get('experience_required', ''), data.get('education_required', ''))
        )
        conn.commit()
        job_id = conn.execute('SELECT last_insert_rowid()').fetchone()[0]
        conn.close()
        return jsonify({'success': True, 'job_id': job_id, 'message': 'Job posting created!'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    try:
        conn  = get_db()
        total = conn.execute('SELECT COUNT(*) as c FROM resumes').fetchone()['c']
        matched = conn.execute('SELECT COUNT(*) as c FROM resumes WHERE recommended=1').fetchone()['c']
        avg   = conn.execute('SELECT AVG(matched_score) as a FROM resumes').fetchone()['a'] or 0
        conn.close()
        return jsonify({'success': True, 'analytics': {
            'total_resumes': total,
            'matched_resumes': matched,
            'matched_percentage': round((matched / total * 100) if total else 0, 2),
            'average_score': round(avg, 2),
        }})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'service': 'Resume Screening System'})


init_db()

if __name__ == '__main__':
    app.run(debug=True, port=5000)