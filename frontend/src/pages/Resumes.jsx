import React, { useState, useEffect } from 'react'
import { getResumes } from '../api'
import { FileText, CheckCircle, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Resumes() {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchResumes()
  }, [])

  const fetchResumes = async () => {
    try {
      const response = await getResumes()
      setResumes(response.data.resumes)
    } catch (error) {
      toast.error('Failed to load resumes')
    } finally {
      setLoading(false)
    }
  }

  const filteredResumes = resumes.filter(resume => {
    if (filter === 'recommended') return resume.recommended === 1
    if (filter === 'not-recommended') return resume.recommended === 0
    return true
  })

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-gray-400">Loading resumes...</div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold gradient-text mb-2">Screened Resumes</h1>
        <p className="text-gray-400">View and manage all analyzed resumes</p>
      </div>

      {/* Filter */}
      <div className="mb-6 flex gap-3">
        {['all', 'recommended', 'not-recommended'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              filter === f
                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50'
                : 'bg-gray-800/30 text-gray-400 hover:text-white border border-gray-700'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1).replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Resumes List */}
      <div className="grid gap-4">
        {filteredResumes.length === 0 ? (
          <div className="card p-12 text-center">
            <FileText size={48} className="text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No resumes found</p>
          </div>
        ) : (
          filteredResumes.map(resume => (
            <div key={resume.id} className="card p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold">{resume.candidate_name}</h3>
                    {resume.recommended === 1 ? (
                      <span className="badge badge-success">
                        <CheckCircle size={14} className="inline mr-1" />
                        Recommended
                      </span>
                    ) : (
                      <span className="badge badge-warning">
                        <AlertCircle size={14} className="inline mr-1" />
                        Review
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                    <div>
                      <p className="text-gray-500">Email</p>
                      <p className="text-gray-300">{resume.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Phone</p>
                      <p className="text-gray-300">{resume.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Match Score</p>
                      <p className="text-blue-400 font-bold">{resume.matched_score?.toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Screened</p>
                      <p className="text-gray-300">{new Date(resume.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
