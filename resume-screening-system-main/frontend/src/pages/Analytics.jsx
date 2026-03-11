import React, { useState, useEffect } from 'react'
import { getAnalytics, getResumes } from '../api'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import toast from 'react-hot-toast'

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null)
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [analyticsRes, resumesRes] = await Promise.all([
        getAnalytics(),
        getResumes()
      ])
      setAnalytics(analyticsRes.data.analytics)
      setResumes(resumesRes.data.resumes)
    } catch (error) {
      toast.error('Failed to load analytics data')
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

  // Prepare chart data
  const scoreDistribution = [
    { range: '0-20%', count: resumes.filter(r => r.matched_score < 20).length },
    { range: '20-40%', count: resumes.filter(r => r.matched_score >= 20 && r.matched_score < 40).length },
    { range: '40-60%', count: resumes.filter(r => r.matched_score >= 40 && r.matched_score < 60).length },
    { range: '60-80%', count: resumes.filter(r => r.matched_score >= 60 && r.matched_score < 80).length },
    { range: '80-100%', count: resumes.filter(r => r.matched_score >= 80).length },
  ]

  const recommendationData = [
    { name: 'Recommended', value: analytics?.matched_resumes || 0, fill: '#22c55e' },
    { name: 'Under Review', value: (analytics?.total_resumes || 0) - (analytics?.matched_resumes || 0), fill: '#eab308' },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold gradient-text mb-2">Analytics</h1>
        <p className="text-gray-400">Detailed screening insights and statistics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Score Distribution */}
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-6">Score Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={scoreDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="range" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  background: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="count" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recommendation Pie */}
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-6">Recommendation Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={recommendationData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {recommendationData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6">
          <p className="text-gray-400 text-sm mb-2">Total Screened</p>
          <h3 className="text-2xl font-bold gradient-text">{analytics?.total_resumes}</h3>
          <p className="text-xs text-gray-500 mt-2">All resumes analyzed</p>
        </div>

        <div className="card p-6">
          <p className="text-gray-400 text-sm mb-2">Quality Matched</p>
          <h3 className="text-2xl font-bold gradient-text">{analytics?.matched_resumes}</h3>
          <p className="text-xs text-gray-500 mt-2">{analytics?.matched_percentage?.toFixed(1)}% match rate</p>
        </div>

        <div className="card p-6">
          <p className="text-gray-400 text-sm mb-2">Average Score</p>
          <h3 className="text-2xl font-bold gradient-text">{analytics?.average_score?.toFixed(1)}%</h3>
          <p className="text-xs text-gray-500 mt-2">Mean scoring across all resumes</p>
        </div>
      </div>
    </div>
  )
}
