import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { repositoriesAPI, modelVersionsAPI } from '../api/repositories'
import type { RepositoryDetail as RepositoryDetailType} from '../api/repositories'
import { useAuth } from '../context/AuthContext'
import { formatDistanceToNow } from 'date-fns'

export const RepositoryDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()

  const [repo, setRepo] = useState<RepositoryDetailType | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showUploadForm, setShowUploadForm] = useState(false)
  const [showModelCard, setShowModelCard] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [versionNumber, setVersionNumber] = useState('')
  const [framework, setFramework] = useState('')
  const [description, setDescription] = useState('')
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    const loadRepository = async () => {
      try {
        const response = await repositoriesAPI.get(parseInt(id!))
        setRepo(response.data)
      } catch (err) {
        setError('Failed to load repository')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadRepository()
  }, [id])

  const isOwner = repo && user && repo.owner_id === user.id

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadFile || !versionNumber || !framework) {
      setError('Please fill in all required fields')
      return
    }

    setUploading(true)
    setError('')

    try {
      await modelVersionsAPI.upload(parseInt(id!), uploadFile, versionNumber, framework, description)
      // Refresh repository data
      const response = await repositoriesAPI.get(parseInt(id!))
      setRepo(response.data)
      setShowUploadForm(false)
      setUploadFile(null)
      setVersionNumber('')
      setFramework('')
      setDescription('')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteVersion = async (versionId: number) => {
    if (!window.confirm('Are you sure you want to delete this version?')) return

    try {
      await modelVersionsAPI.delete(versionId)
      // Refresh repository data
      const response = await repositoriesAPI.get(parseInt(id!))
      setRepo(response.data)
    } catch (err) {
      setError('Failed to delete version')
    }
  }

  const handleDownloadVersion = async (versionId: number, filename: string) => {
    try {
      const response = await modelVersionsAPI.download(versionId)
      const url = window.URL.createObjectURL(response.data as Blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      setError('Failed to download file')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading repository...</p>
        </div>
      </div>
    )
  }

  if (!repo) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl font-semibold text-slate-900">Repository not found</p>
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
        <div className="mb-8">
          <Link to="/repositories" className="text-blue-600 hover:text-blue-700 text-sm font-medium mb-4 inline-block">
            ← Back to Models
          </Link>

          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{repo.name}</h1>
              <p className="text-slate-600 mt-2">
                By{' '}
                <Link to={`/profile/${repo.owner.username}`} className="text-blue-600 hover:text-blue-700">
                  {repo.owner.username}
                </Link>
              </p>
            </div>

            {isOwner && (
              <div className="flex space-x-2">
                <Link to={`/repositories/${repo.id}/edit`} className="btn-secondary">
                  Edit
                </Link>
              </div>
            )}
          </div>

          {repo.description && <p className="text-slate-700 mt-4">{repo.description}</p>}

          <div className="flex flex-wrap gap-3 mt-4">
            <span className="badge">{repo.framework}</span>
            {repo.tags &&
              repo.tags.split(',').map((tag, i) => (
                <span key={i} className="text-xs bg-slate-200 text-slate-700 px-3 py-1 rounded-full">
                  {tag.trim()}
                </span>
              ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="border-b border-slate-200 mb-8 flex space-x-6">
          <button
            onClick={() => setShowModelCard(false)}
            className={`pb-3 font-medium transition ${
              !showModelCard ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Versions
          </button>
          <button
            onClick={() => setShowModelCard(true)}
            className={`pb-3 font-medium transition ${
              showModelCard ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Model Card
          </button>
        </div>

        {/* Versions Section */}
        {!showModelCard && (
          <div>
            {isOwner && (
              <div className="mb-8">
                {!showUploadForm ? (
                  <button onClick={() => setShowUploadForm(true)} className="btn-primary">
                    Upload New Version
                  </button>
                ) : (
                  <div className="card">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">Upload Model Version</h3>
                    <form onSubmit={handleUpload} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">File</label>
                        <input
                          type="file"
                          onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                          className="input-field"
                          accept=".pt,.pth,.onnx,.keras,.h5,.pb,.tflite,.safetensors"
                          required
                          disabled={uploading}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Version Number</label>
                          <input
                            type="text"
                            value={versionNumber}
                            onChange={(e) => setVersionNumber(e.target.value)}
                            placeholder="e.g., 1.0.0"
                            className="input-field"
                            required
                            disabled={uploading}
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Framework</label>
                          <input
                            type="text"
                            value={framework}
                            onChange={(e) => setFramework(e.target.value)}
                            placeholder="e.g., PyTorch"
                            className="input-field"
                            required
                            disabled={uploading}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                        <textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Optional description of this version"
                          className="input-field"
                          rows={3}
                          disabled={uploading}
                        />
                      </div>

                      <div className="flex space-x-2">
                        <button type="submit" disabled={uploading} className="btn-primary">
                          {uploading ? 'Uploading...' : 'Upload'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowUploadForm(false)}
                          className="btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {repo.versions && repo.versions.length > 0 ? (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Model Versions ({repo.versions.length})</h3>
                {repo.versions.map((version) => (
                  <div key={version.id} className="card">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-semibold text-slate-900">v{version.version_number}</h4>
                          <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded">
                            {version.framework}
                          </span>
                        </div>
                        {version.description && <p className="text-slate-600 mt-2">{version.description}</p>}
                        <div className="flex items-center space-x-4 mt-3 text-xs text-slate-600">
                          <span>{version.filename}</span>
                          <span>{(version.file_size / (1024 * 1024)).toFixed(2)} MB</span>
                          <span>{formatDistanceToNow(new Date(version.created_at), { addSuffix: true })}</span>
                        </div>
                      </div>

                      <div className="flex space-x-2 ml-4">
                        <button
                          onClick={() => handleDownloadVersion(version.id, version.filename)}
                          className="btn-secondary text-sm"
                        >
                          Download
                        </button>
                        {isOwner && (
                          <button
                            onClick={() => handleDeleteVersion(version.id)}
                            className="btn-danger text-sm"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card text-center py-8">
                <p className="text-slate-600">No versions uploaded yet</p>
                {isOwner && (
                  <p className="text-slate-600 text-sm mt-2">Upload a model file to get started</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Model Card Section */}
        {showModelCard && (
          <div className="card">
            <h3 className="text-xl font-semibold text-slate-900 mb-6">Model Card</h3>

            <div className="space-y-6">
              <div>
                <h4 className="font-semibold text-slate-900 mb-2">Problem Statement</h4>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {repo.problem_statement || 'No information provided'}
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-900 mb-2">Input Format</h4>
                <p className="text-slate-700 whitespace-pre-wrap">{repo.input_format || 'No information provided'}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-900 mb-2">Output Format</h4>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {repo.output_format || 'No information provided'}
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-900 mb-2">Example Usage</h4>
                <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm">
                  {repo.example_usage || '# No example provided'}
                </pre>
              </div>
            </div>

            {isOwner && (
              <Link to={`/repositories/${repo.id}/edit`} className="btn-primary mt-6 inline-block">
                Edit Model Card
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
