# **App Name**: LSETF Talent Streamline

## Core Features:

- Data Ingestion: Accept applicant data in PDF, DOCX, CSV, and form inputs.
- Resume Parsing: Extract key fields from resumes using NLP, such as skills, education, and experience.
- Weighted Scoring: Define and apply weighted criteria to applicant data (e.g., skills, experience, education).
- Ranking Engine: Generate a ranked list of applicants based on scoring, providing clear reasons for each ranking; the LLM will use tool use to help choose and apply ranking criteria for the final ordering.
- Bias Mitigation Tool: Offer optional data anonymization during scoring to reduce bias.
- Evaluator Dashboard: Provide a simple web UI to upload applicants and view the ranked shortlist with search and filter options.
- API Endpoint: Offer API endpoints (REST/GraphQL) for exporting the ranked results.

## Style Guidelines:

- Primary color: Soft blue (#64B5F6) for a trustworthy and calming feel.
- Background color: Very light blue (#E3F2FD).
- Accent color: Muted green (#81C784) to highlight key actions.
- Body and headline font: 'PT Sans', a modern yet friendly sans-serif.
- Use clean and professional icons for clarity.
- Maintain a clean, structured layout for easy navigation.
- Subtle animations to guide users and provide feedback on interactions.