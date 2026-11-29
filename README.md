# 🩺 MedStat

MedStat is a web app for teaching medical statistics. It is made for **professors** who want to publish course material and exams, and **students** who want to study and test themselves. The whole interface is in Persian (right-to-left) and works as an installable app (PWA) on phones and desktops.

## What the project does

**Professors can:**
- Write lessons with a rich-text editor (text, images, sections)
- Create multiple-choice exams with explanations and an optional time limit
- Upload PDF files for students to download
- Post announcements on specific dates
- See the list of students

**Students can:**
- Read lessons section by section (progress is tracked)
- Take an exam only after finishing its lesson
- Try each exam up to 3 times (a perfect score ends the attempts early)
- Review correct answers and explanations afterwards
- Highlight and save important text from lessons
- Download PDFs and see announcements on a Jalali calendar

## How it works

The project has two parts that run together:

| Part | Folder | Technology | Runs at |
|------|--------|------------|---------|
| Frontend (what users see) | `frontend/` | React, TypeScript, Vite | http://localhost:5173 |
| Backend (API and database) | `backend/` | Flask, SQLite, JWT login | http://localhost:5000 |

The frontend talks to the backend through the API. Users log in as a student, professor, or admin, and each role sees different pages.

## How to run the project

### You need
- [Python 3.10+](https://www.python.org/downloads/)
- [Node.js 18+](https://nodejs.org/)

### 1. Start the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # Windows: copy .env.example .env
python init_db.py                # creates the database and sample users
python run.py
```

The API is now running at http://localhost:5000, and the API documentation is at http://localhost:5000/docs/.

> On Windows you can double-click `start.bat` instead of the steps above.

### 2. Start the frontend

Open a **second terminal**:

```bash
cd frontend
npm install
cp .env.example .env             # Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173 in your browser.

### 3. Log in

| Role | Username | Password |
|------|----------|----------|
| Professor | `professor` | `prof123` |
| Student | `student` | `student123` |
| Admin | `admin` | `admin123` |

Students can also register themselves from the register page.

## Settings (optional)

Edit `backend/.env` to enable password reset by email:

```
MAIL_USERNAME=your-gmail@gmail.com
MAIL_APP_PASSWORD=your-16-character-gmail-app-password
```

For production, also set `SECRET_KEY` and `JWT_SECRET_KEY` to long random values.

## Build for production

```bash
cd frontend
npm run build
```

> ⚠️ The accounts above are for development only. Change them before putting the project online.
