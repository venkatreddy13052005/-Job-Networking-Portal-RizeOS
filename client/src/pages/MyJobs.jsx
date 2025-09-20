import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { toast } from 'react-hot-toast'
import { 
  Briefcase, MapPin, Clock, DollarSign, Calendar,
  Users, Eye, Edit, Trash2, Plus, Loader, AlertCircle,
  Filter, Search
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'

const MyJobs = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState({ status: '', search: '' })
  const [activeTab, setActiveTab] = useState('posted') // 'posted' or 'applied'
  const [selectedJob, setSelectedJob] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  // Fetch posted jobs
  const { data: postedJobsData, isLoading: loadingPosted } = useQuery(
    ['posted-jobs', user?._id],
    () => api.get('/jobs/my-jobs'),
    { enabled: !!user }
  )
  const postedJobs = postedJobsData?.data?.data?.jobs || []

  // Fetch applied jobs
  const { data: appliedJobsData, isLoading: loadingApplied } = useQuery(
    ['applied-jobs', user?._id],
    () => api.get(`/jobs/applied/${user._id}`),
    { enabled: !!user }
  )
  const appliedJobs = appliedJobsData?.data?.jobs || []

  // Determine which jobs to display
  const jobs = activeTab === 'posted' ? postedJobs : appliedJobs
  const isLoading = activeTab === 'posted' ? loadingPosted : loadingApplied

  // Apply filters
  const filteredJobs = jobs.filter(job => {
    if (filters.status && job.status !== filters.status) return false
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase()
      return (
        job.title.toLowerCase().includes(searchTerm) ||
        job.company?.toLowerCase().includes(searchTerm) ||
        job.location?.toLowerCase().includes(searchTerm)
      )
    }
    return true
  })

  // Delete job mutation (only for posted jobs)
  const deleteJobMutation = useMutation(
    async (jobId) => {
      const response = await api.delete(`/jobs/${jobId}`)
      return response.data
    },
    {
      onSuccess: () => {
        toast.success('Job deleted successfully!')
        queryClient.invalidateQueries(['posted-jobs'])
        setShowDeleteModal(false)
        setSelectedJob(null)
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to delete job')
      }
    }
  )

  const handleDeleteJob = () => {
    if (selectedJob) {
      deleteJobMutation.mutate(selectedJob._id)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'paused': return 'bg-yellow-100 text-yellow-800'
      case 'closed': return 'bg-red-100 text-red-800'
      case 'draft': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Not specified'
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`
    if (min) return `$${min.toLocaleString()}+`
    if (max) return `Up to $${max.toLocaleString()}`
    return 'Not specified'
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card text-center py-12">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Login Required</h2>
            <p className="text-gray-600 mb-4">Please log in to view your jobs.</p>
            <Link to="/login" className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              Login
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">My Jobs</h1>
          {activeTab === 'posted' && (
            <Link to="/post-job" className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              <Plus className="w-4 h-4 mr-2" /> Post New Job
            </Link>
          )}
        </div>

        {/* Tabs */}
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setActiveTab('posted')}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'posted' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300'}`}
          >
            Posted Jobs
          </button>
          <button
            onClick={() => setActiveTab('applied')}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'applied' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300'}`}
          >
            Applied Jobs
          </button>
        </div>

        {/* Filters */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search jobs..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                className="px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="closed">Closed</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
        </div>

        {/* Jobs List */}
        {isLoading ? (
          <div className="card flex justify-center py-12">
            <Loader className="w-8 h-8 animate-spin text-primary-600" />
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="card text-center py-12">
            <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              {jobs.length === 0 ? 'No Jobs' : 'No Jobs Found'}
            </h2>
            <p className="text-gray-600">
              {jobs.length === 0
                ? 'No jobs available for this tab.'
                : 'No jobs match your filters.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredJobs.map(job => (
              <div key={job._id} className="card">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      <Link to={`/jobs/${job._id}`} className="hover:text-primary-600">{job.title}</Link>
                    </h3>
                    <div className="flex items-center text-gray-600 mb-2">
                      <Briefcase className="w-4 h-4 mr-1" /> {job.company || 'Company not specified'}
                    </div>
                    <div className="flex items-center text-gray-600 mb-2">
                      <MapPin className="w-4 h-4 mr-1" /> {job.location || 'Location not specified'}
                    </div>
                    <div className="flex items-center text-gray-600">
                      <DollarSign className="w-4 h-4 mr-1" /> {formatSalary(job.minBudget, job.maxBudget)}
                    </div>
                  </div>

                  {/* Actions */}
                  {activeTab === 'posted' && (
                    <div className="flex items-center space-x-2 mt-4 lg:mt-0 lg:ml-4">
                      <Link to={`/jobs/${job._id}`} className="px-4 py-2 border border-gray-300 rounded-lg flex items-center">
                        <Eye className="w-4 h-4 mr-2" /> View
                      </Link>
                      <Link to={`/jobs/${job._id}/edit`} className="px-4 py-2 border border-gray-300 rounded-lg flex items-center">
                        <Edit className="w-4 h-4 mr-2" /> Edit
                      </Link>
                      <button onClick={() => { setSelectedJob(job); setShowDeleteModal(true) }} className="px-4 py-2 border border-red-300 text-red-700 rounded-lg flex items-center">
                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Delete Modal */}
        {showDeleteModal && selectedJob && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Delete Job</h3>
              <p className="text-gray-600 mb-6">Are you sure you want to delete "{selectedJob.title}"?</p>
              <div className="flex justify-end space-x-3">
                <button onClick={() => setShowDeleteModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg">Cancel</button>
                <button onClick={handleDeleteJob} className="px-4 py-2 bg-red-600 text-white rounded-lg">
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default MyJobs
