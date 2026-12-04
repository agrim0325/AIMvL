import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { repositoriesAPI, usersAPI } from '../api/repositories'
import { useAuth } from '../context/AuthContext'
import { formatDistanceToNow } from 'date-fns'

interface UserProfile {
  id: number
  username: string
  email: string
  bio?: string
  created_at: string
}

export const UserProfile: React.FC = () => {
  const { username: usernameParam } = useParams<{ username?: string }>()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [repositories, setRepositories] = useState<any[]>([])
  const [bio, setBio] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editingBio, setEditingBio] = useState(false)

  const isCurrentUser = !usernameParam || usernameParam === currentUser?.username

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true)
        const username = usernameParam || currentUser?.username

        if (!username) {
          navigate('/login')
          return
        }

        const profileRes = await usersAPI.getProfile(username)
        setProfile(profileRes.data)
        setBio(profileRes.data.bio || '')

        const reposRes = await repositoriesAPI.getByOwner(username)
        setRepositories(reposRes.data.items)
      } catch (err) {
        setError('Failed to load profile')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [usernameParam, currentUser, navigate])

  const handleUpdateBio = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      await usersAPI.updateProfile(bio)
      setEditingBio(false)
      // Reload profile
      if (profile) {
        setProfile({ ...profile, bio })
      }
    } catch (err) {
      setError('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl font-semibold text-slate-900">User not found</p>
          <Link to="/repositories" className="text-blue-600 hover:text-blue-700 mt-4 inline-block">
            Back to repositories
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <Link to="/repositories" className="text-blue-600 hover:text-blue-700 text-sm font-medium mb-4 inline-block">
          ← Back to Models
        </Link>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-8 mb-8">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">
                    {profile.username[0].toUpperCase()}
                  </span>
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-slate-900">{profile.username}</h1>
                  <p className="text-slate-600 mt-1">{profile.email}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    Joined {formatDistanceToNow(new Date(profile.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>

              {/* Bio Section */}
              <div className="mt-6">
                {editingBio && isCurrentUser ? (
                  <form onSubmit={handleUpdateBio} className="space-y-3">
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tell us about yourself..."
                      className="input-field"
                      rows={3}
                      disabled={saving}
                      maxLength={500}
                    />
                    <div className="flex space-x-2">
                      <button type="submit" disabled={saving} className="btn-primary text-sm">
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBio(false)
                          setBio(profile.bio || '')
                        }}
                        className="btn-secondary text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    {profile.bio ? (
                      <p className="text-slate-700">{profile.bio}</p>
                    ) : (
                      <p className="text-slate-500 italic">No bio added yet</p>
                    )}
                    {isCurrentUser && (
                      <button
                        onClick={() => setEditingBio(true)}
                        className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-3"
                      >
                        Edit bio
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Repositories Section */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-6">
            Repositories ({repositories.length})
          </h2>

          {repositories.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-slate-600">
                {isCurrentUser ? 'You haven\'t created any repositories yet' : 'No public repositories'}
              </p>
              {isCurrentUser && (
                <Link to="/create" className="text-blue-600 hover:text-blue-700 font-medium mt-2 inline-block">
                  Create one →
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {repositories.map((repo) => (
                <Link
                  key={repo.id}
                  to={`/repositories/${repo.id}`}
                  className="card hover:shadow-md cursor-pointer transition"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold text-slate-900">{repo.name}</h3>
                        <span className="badge">{repo.framework}</span>
                      </div>
                      {repo.description && (
                        <p className="text-slate-600 mt-2 line-clamp-2">{repo.description}</p>
                      )}
                      {repo.tags && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {repo.tags.split(',').map((tag: string, i: number) => (
                            <span
                              key={i}
                              className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded"
                            >
                              {tag.trim()}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-xs text-slate-600">
                        {formatDistanceToNow(new Date(repo.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
