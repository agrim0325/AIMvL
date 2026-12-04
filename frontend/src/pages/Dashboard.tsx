import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { repositoriesAPI, statsAPI } from '../api/repositories'
import { useAuth } from '../context/AuthContext'
import { formatDistanceToNow } from 'date-fns'

interface Stats {
  repositories: number
  model_versions: number
  users: number
}

interface RecentRepo {
  id: number
  name: string
  framework: string
  owner_id: number
  created_at: string
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [recentRepos, setRecentRepos] = useState<RecentRepo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [statsRes, reposRes] = await Promise.all([
          statsAPI.getStats(),
          repositoriesAPI.list(1, 5),
        ])
        setStats(statsRes.data as Stats)
        setRecentRepos(reposRes.data.items as RecentRepo[])
      } catch (err) {
        setError('Failed to load dashboard data')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Welcome, {user?.username}!</h1>
          <p className="text-slate-600 mt-2">Manage and share your machine learning models</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats && (
            <>
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Total Repositories</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">{stats.repositories}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">📦</span>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Model Versions</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">{stats.model_versions}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">📈</span>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Contributors</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">{stats.users}</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">👥</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Link
            to="/create"
            className="card cursor-pointer hover:shadow-lg bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200"
          >
            <div className="flex items-center space-x-4">
              <div className="text-3xl">✨</div>
              <div>
                <h3 className="font-bold text-slate-900">Create Repository</h3>
                <p className="text-slate-600 text-sm">Start a new model repository</p>
              </div>
              <div className="ml-auto">→</div>
            </div>
          </Link>

          <Link
            to="/repositories"
            className="card cursor-pointer hover:shadow-lg bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200"
          >
            <div className="flex items-center space-x-4">
              <div className="text-3xl">🔍</div>
              <div>
                <h3 className="font-bold text-slate-900">Browse Models</h3>
                <p className="text-slate-600 text-sm">Explore all repositories</p>
              </div>
              <div className="ml-auto">→</div>
            </div>
          </Link>
        </div>

        {/* Recent Repositories */}
        {recentRepos.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900">Recent Repositories</h2>
              <Link to="/repositories" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                View All →
              </Link>
            </div>

            <div className="space-y-3">
              {recentRepos.map((repo) => (
                <Link
                  key={repo.id}
                  to={`/repositories/${repo.id}`}
                  className="card hover:shadow-md cursor-pointer flex justify-between items-center"
                >
                  <div>
                    <h3 className="font-semibold text-slate-900">{repo.name}</h3>
                    <p className="text-slate-600 text-sm">{repo.framework}</p>
                  </div>
                  <span className="text-slate-600 text-xs">
                    {formatDistanceToNow(new Date(repo.created_at), { addSuffix: true })}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
