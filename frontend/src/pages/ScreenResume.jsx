import React, { useState, useRef } from 'react'
import { uploadResume } from '../api'
import { Upload, FileText, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ScreenResume() {
  const [formData, setFormData] = useState({
    candidate_name: '',
    email: '',
    phone: '',
    resume_text: '',
    resume_file: null
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const fileInputRef = useRef(null)

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Store the file object instead of reading as text (PDFs are binary!)
      const fileMessage = `📄 ${file.name}\n(${(file.size / 1024).toFixed(2)} KB)\n\nClick "Screen Resume" to extract and analyze.`
      setFormData(prev => ({ ...prev, resume_file: file, resume_text: fileMessage }))
      toast.success(`Resume file selected: ${file.name}`)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.candidate_name) {
      toast.error('Please fill in candidate name')
      return
    }
    if (!formData.resume_file && !formData.resume_text.trim()) {
      toast.error('Please upload a resume file or paste text')
      return
    }

    setLoading(true)
    try {
      const response = await uploadResume(formData)
      setResult(response.data)
      toast.success(response.data.message)
      setFormData({ candidate_name: '', email: '', phone: '', resume_text: '', resume_file: null })
      fileInputRef.current.value = ''
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to screen resume')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold gradient-text mb-2">Screen Resume</h1>
        <p className="text-gray-400">Upload and analyze candidate resumes for job matching</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-2">
          <div className="card p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">Candidate Name *</label>
                <input
                  type="text"
                  name="candidate_name"
                  value={formData.candidate_name}
                  onChange={handleInputChange}
                  placeholder="Enter full name"
                  className="input-field w-full"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="candidate@example.com"
                    className="input-field w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+1 (555) 000-0000"
                    className="input-field w-full"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Resume Text *</label>
                <div className={`mb-3 p-4 rounded-lg border transition-colors ${
                  formData.resume_file 
                    ? 'bg-green-500/10 border-green-500/50' 
                    : 'bg-gray-800/30 border-gray-700 cursor-pointer hover:border-blue-500/50'
                }`}
                  onClick={() => !formData.resume_file && fileInputRef.current?.click()}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".txt,.pdf"
                    className="hidden"
                  />
                  <div className="flex items-center gap-3">
                    <Upload size={20} className={formData.resume_file ? 'text-green-400' : 'text-blue-400'} />
                    <div>
                      <p className="font-medium">{formData.resume_file ? '✓ File Selected' : 'Click to upload resume file'}</p>
                      <p className="text-xs text-gray-500">{formData.resume_file ? `${formData.resume_file.name}` : 'or paste resume text below'}</p>
                    </div>
                  </div>
                </div>
                <textarea
                  name="resume_text"
                  value={formData.resume_text}
                  onChange={handleInputChange}
                  placeholder="Paste your resume text here or upload a file..."
                  className={`input-field w-full h-40 resize-none ${formData.resume_file ? 'opacity-70 cursor-not-allowed' : ''}`}
                  readOnly={formData.resume_file ? true : false}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Analyzing Resume...' : 'Screen Resume'}
              </button>
            </form>
          </div>
        </div>

        {/* Result */}
        {result && (
          <div className="card p-8">
            <div className="flex items-center gap-2 mb-6">
              <CheckCircle size={24} className="text-green-400" />
              <h2 className="text-xl font-bold">Analysis Result</h2>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-sm text-gray-400 mb-1">Match Score</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-bold gradient-text">{result.match_score}%</h3>
                </div>
                <div className="mt-3 w-full bg-gray-800 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full"
                    style={{ width: `${result.match_score}%` }}
                  />
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-400 mb-3">Recommendation</p>
                {result.recommended ? (
                  <span className="badge badge-success text-base py-2 px-4">✓ Recommended</span>
                ) : (
                  <span className="badge badge-warning text-base py-2 px-4">⚠ Review</span>
                )}
              </div>

              <div>
                <p className="text-sm text-gray-400 mb-3">Skills Detected</p>
                <div className="flex flex-wrap gap-2">
                  {result.skills_found?.length > 0 ? (
                    result.skills_found.map((skill, idx) => (
                      <span key={idx} className="badge badge-success text-xs">
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-gray-500">No skills detected</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
