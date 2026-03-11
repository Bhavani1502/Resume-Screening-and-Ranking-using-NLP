import React, { useState, useEffect } from 'react'
import { getAnalytics } from '../api'
import { Users, CheckCircle, TrendingUp, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Dashboard() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const fetchAnalytics = async () => {
    try {
      const response = await getAnalytics()
      setAnalytics(response.data.analytics)
    } catch (error) {
      toast.error('Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-gray-400">Loading analytics...</div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold gradient-text mb-2">Resume Screening Dashboard</h1>
        <p className="text-gray-400">Intelligent resume analysis and candidate screening</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Resumes */}
        <div className="card p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm mb-2">Total Resumes</p>
              <h3 className="text-3xl font-bold gradient-text">{analytics?.total_resumes || 0}</h3>
              <p className="text-xs text-gray-500 mt-2">Uploaded & analyzed</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Users size={24} className="text-blue-400" />
            </div>
          </div>
        </div>

        {/* Matched Resumes */}
        <div className="card p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm mb-2">Matched Resumes</p>
              <h3 className="text-3xl font-bold gradient-text">{analytics?.matched_resumes || 0}</h3>
              <p className="text-xs text-gray-500 mt-2">Qualified candidates</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center">
              <CheckCircle size={24} className="text-green-400" />
            </div>
          </div>
        </div>

        {/* Match Percentage */}
        <div className="card p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm mb-2">Match Rate</p>
              <h3 className="text-3xl font-bold gradient-text">{analytics?.matched_percentage?.toFixed(1) || 0}%</h3>
              <p className="text-xs text-gray-500 mt-2">Qualification rate</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-cyan-500/10 flex items-center justify-center">
              <TrendingUp size={24} className="text-cyan-400" />
            </div>
          </div>
        </div>

        {/* Average Score */}
        <div className="card p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm mb-2">Average Score</p>
              <h3 className="text-3xl font-bold gradient-text">{analytics?.average_score?.toFixed(1) || 0}%</h3>
              <p className="text-xs text-gray-500 mt-2">Mean match score</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-yellow-500/10 flex items-center justify-center">
              <AlertCircle size={24} className="text-yellow-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="card p-8 mb-8">
        <h2 className="text-xl font-bold mb-6">System Overview</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="font-medium">Resume Analysis Engine</p>
              <p className="text-sm text-gray-400">TF-IDF + Machine Learning based screening</p>
            </div>
            <span className="badge badge-success">Active</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="font-medium">Skill Extraction</p>
              <p className="text-sm text-gray-400">NLP-based technical skill detection</p>
            </div>
            <span className="badge badge-success">Active</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="font-medium">Job Matching</p>
              <p className="text-sm text-gray-400">Intelligent job-resume compatibility analysis</p>
            </div>
            <span className="badge badge-success">Active</span>
          </div>
        </div>
      </div>
    </div>
  )
}
