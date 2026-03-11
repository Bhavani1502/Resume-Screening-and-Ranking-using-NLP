import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Auto-attach Bearer token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rs_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-logout on 401
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('rs_token')
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)

// Auth
export const signup = (data) => api.post('/auth/signup', data)
export const login  = (data) => api.post('/auth/login', data)
export const logout = ()     => api.post('/auth/logout')
export const getMe  = ()     => api.get('/auth/me')

// Resumes
export const uploadResume = (resumeData) => {
  if (resumeData.resume_file) {
    const formData = new FormData()
    formData.append('file', resumeData.resume_file)
    formData.append('candidate_name', resumeData.candidate_name)
    formData.append('email', resumeData.email)
    formData.append('phone', resumeData.phone)
    formData.append('job_id', resumeData.job_id || 1)
    return api.post('/upload-resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }
  return api.post('/upload-resume', {
    resume_text:    resumeData.resume_text,
    candidate_name: resumeData.candidate_name,
    email:          resumeData.email,
    phone:          resumeData.phone,
    job_id:         resumeData.job_id || 1,
  })
}

export const getResumes = ()   => api.get('/resumes')
export const getResume  = (id) => api.get(`/resumes/${id}`)

// Jobs
export const createJobPosting = (data) => api.post('/job-postings', data)
export const getJobPostings   = ()     => api.get('/job-postings')

// Analytics & Health
export const getAnalytics = () => api.get('/analytics')
export const healthCheck  = () => api.get('/health')

export default api