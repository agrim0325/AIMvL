import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { repositoriesAPI, Repository } from '../api/repositories'
import { formatDistanceToNow } from 'date-fns'

export const RepositoriesList: React.FC = () => {
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [framework, setFramework] = useState('')
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')

  const per_page = 20

  useEffect(() => {
    const loadRepositories = async () => {
      try {
        setLoading(true)
        const response = searchQuery
          ? await repositoriesAPI.search(searchQuery, framework, undefined, page)
          : await repositoriesAPI.list(page, per_page)

        setRepositories(response.data.items)
        setTotal(response.data.total)
        setError('')
      } catch (err) {
        setError('Failed to load repositories')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadRepositories()
  }, [searchQuery, framework, page])

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setPage(1)
  }

  const totalPages = Math.ceil(total / per_page)

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Browse Models</h1>
          <p className="text-slate-600 mt-2">Discover and explore machine learning models</p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="mb-8 bg-white rounded-lg shadow-sm p-6 border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-slate-700 mb-2">
                Search
              </label>
              <input
                id="search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, description, or tags..."
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="framework" className="block text-sm font-medium text-slate-700 mb-2">
                Framework
              </label>
              <select
                id="framework"
                value={framework}
                onChange={(e) => setFramework(e.target.value)}
                className="input-field"
              >
                <option value="">All Frameworks</option>
                <option value="PyTorch">PyTorch</option>
                <option value="TensorFlow">TensorFlow</option>
                <option value="ONNX">ONNX</option>
                <option value="Keras">Keras</option>
              </select>
            </div>

            <div className="flex items-end">
              <button type="submit" className="w-full btn-primary">
                Search
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Results */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-slate-600">Loading repositories...</p>
              </div>
            </div>
          ) : repositories.length === 0 ? (
            <div className="text-center py-12 card">
              <p className="text-slate-600">No repositories found</p>
              <Link to="/create" className="text-blue-600 hover:text-blue-700 font-medium mt-2 inline-block">
                Create one →
              </Link>
            </div>
          ) : (
            <>
              <div className="text-sm text-slate-600 mb-4">
                Showing {repositories.length} of {total} repositories
              </div>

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
                          {repo.tags.split(',').map((tag, i) => (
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
            </>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex justify-center items-center space-x-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="btn-secondary disabled:opacity-50"
            >
              Previous
            </button>

            <span className="text-slate-600 text-sm">
              Page {page} of {totalPages}
            </span>

            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="btn-secondary disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
