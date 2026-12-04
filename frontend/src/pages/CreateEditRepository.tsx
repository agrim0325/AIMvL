import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { repositoriesAPI } from '../api/repositories'
import { useAuth } from '../context/AuthContext'

export const CreateEditRepository: React.FC = () => {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [framework, setFramework] = useState('PyTorch')
  const [tags, setTags] = useState('')
  const [problemStatement, setProblemStatement] = useState('')
  const [inputFormat, setInputFormat] = useState('')
  const [outputFormat, setOutputFormat] = useState('')
  const [exampleUsage, setExampleUsage] = useState('')

  const [loading, setLoading] = useState(!!id)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isEdit = !!id

  useEffect(() => {
    if (!isEdit) return

    const loadRepository = async () => {
      try {
        const response = await repositoriesAPI.get(parseInt(id))
        const repo = response.data

        // Check ownership
        if (repo.owner_id !== user?.id) {
          navigate('/repositories')
          return
        }

        setName(repo.name)
        setDescription(repo.description || '')
        setFramework(repo.framework)
        setTags(repo.tags || '')
        setProblemStatement(repo.problem_statement || '')
        setInputFormat(repo.input_format || '')
        setOutputFormat(repo.output_format || '')
        setExampleUsage(repo.example_usage || '')
      } catch (err) {
        setError('Failed to load repository')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadRepository()
  }, [id, user, navigate, isEdit])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('Repository name is required')
      return
    }

    if (!framework.trim()) {
      setError('Framework is required')
      return
    }

    setSaving(true)

    try {
      const data = {
        name: name.trim(),
        description: description.trim() || undefined,
        framework: framework.trim(),
        tags: tags.trim() || undefined,
        problem_statement: problemStatement.trim() || undefined,
        input_format: inputFormat.trim() || undefined,
        output_format: outputFormat.trim() || undefined,
        example_usage: exampleUsage.trim() || undefined,
      }

      if (isEdit) {
        await repositoriesAPI.update(parseInt(id!), data)
        navigate(`/repositories/${id}`)
      } else {
        const response = await repositoriesAPI.create(data)
        navigate(`/repositories/${response.data.id}`)
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save repository')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this repository? This cannot be undone.')) {
      return
    }

    setSaving(true)

    try {
      await repositoriesAPI.delete(parseInt(id!))
      navigate('/repositories')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete repository')
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link to="/repositories" className="text-blue-600 hover:text-blue-700 text-sm font-medium mb-4 inline-block">
            ← Back to Models
          </Link>
          <h1 className="text-3xl font-bold text-slate-900">
            {isEdit ? `Edit Repository` : 'Create Repository'}
          </h1>
          <p className="text-slate-600 mt-2">
            {isEdit
              ? 'Update your repository information'
              : 'Create a new model repository and start uploading versions'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-6">Basic Information</h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
                  Repository Name *
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="my-awesome-model"
                  className="input-field"
                  disabled={saving}
                  required
                />
                <p className="text-xs text-slate-600 mt-1">A unique identifier for your model repository</p>
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What does this model do? What problem does it solve?"
                  className="input-field"
                  rows={4}
                  disabled={saving}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="framework" className="block text-sm font-medium text-slate-700 mb-1">
                    Framework *
                  </label>
                  <select
                    id="framework"
                    value={framework}
                    onChange={(e) => setFramework(e.target.value)}
                    className="input-field"
                    disabled={saving}
                    required
                  >
                    <option value="PyTorch">PyTorch</option>
                    <option value="TensorFlow">TensorFlow</option>
                    <option value="ONNX">ONNX</option>
                    <option value="Keras">Keras</option>
                    <option value="JAX">JAX</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tags" className="block text-sm font-medium text-slate-700 mb-1">
                    Tags
                  </label>
                  <input
                    id="tags"
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="nlp, vision, classification"
                    className="input-field"
                    disabled={saving}
                  />
                  <p className="text-xs text-slate-600 mt-1">Comma-separated tags for categorization</p>
                </div>
              </div>
            </div>
          </div>

          {/* Model Card */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-6">Model Card</h2>
            <p className="text-sm text-slate-600 mb-6">
              Document your model's architecture, usage, and capabilities for users
            </p>

            <div className="space-y-4">
              <div>
                <label htmlFor="problemStatement" className="block text-sm font-medium text-slate-700 mb-1">
                  Problem Statement
                </label>
                <textarea
                  id="problemStatement"
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="What problem does this model solve? What task does it perform?"
                  className="input-field"
                  rows={3}
                  disabled={saving}
                />
              </div>

              <div>
                <label htmlFor="inputFormat" className="block text-sm font-medium text-slate-700 mb-1">
                  Input Format
                </label>
                <textarea
                  id="inputFormat"
                  value={inputFormat}
                  onChange={(e) => setInputFormat(e.target.value)}
                  placeholder="Describe the expected input format, shape, and type"
                  className="input-field"
                  rows={3}
                  disabled={saving}
                />
              </div>

              <div>
                <label htmlFor="outputFormat" className="block text-sm font-medium text-slate-700 mb-1">
                  Output Format
                </label>
                <textarea
                  id="outputFormat"
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value)}
                  placeholder="Describe the model's output format, shape, and type"
                  className="input-field"
                  rows={3}
                  disabled={saving}
                />
              </div>

              <div>
                <label htmlFor="exampleUsage" className="block text-sm font-medium text-slate-700 mb-1">
                  Example Usage
                </label>
                <textarea
                  id="exampleUsage"
                  value={exampleUsage}
                  onChange={(e) => setExampleUsage(e.target.value)}
                  placeholder="import torch&#10;model = torch.load('model.pt')&#10;output = model(input_data)"
                  className="input-field font-mono text-sm"
                  rows={6}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? (isEdit ? 'Updating...' : 'Creating...') : isEdit ? 'Update Repository' : 'Create Repository'}
              </button>
              <Link to={isEdit ? `/repositories/${id}` : '/repositories'} className="btn-secondary">
                Cancel
              </Link>
            </div>

            {isEdit && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="btn-danger"
              >
                Delete Repository
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
