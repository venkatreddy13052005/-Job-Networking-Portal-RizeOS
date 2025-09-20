import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { toast } from 'react-hot-toast'
import { 
  Briefcase, 
  MapPin, 
  Clock as ClockIcon, 
  DollarSign, 
  Calendar,
  CheckCircle,
  XCircle,
  Eye,
  Loader,
  AlertCircle,
  Filter,
  Search,
  Trash2,
  Edit2
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'

const Applications = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState({ status: '', search: '' })
  const [localApplications, setLocalApplications] = useState([])

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card text-center py-12">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Login Required</h2>
            <p className="text-gray-600 mb-4">Please log in to view jobs and your applications.</p>
            <Link
              to="/login"
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Login
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Fetch all jobs
  const { data: jobsData, isLoading: jobsLoading } = useQuery(
    'jobs',
    () => api.get('/jobs'),
    { staleTime: 5 * 60 * 1000 }
  )
  const jobs = jobsData?.data?.data?.jobs || []

  // Fetch user's applications
  const { data: applicationsData, isLoading: appsLoading } = useQuery(
    ['applications', user._id],
    () => api.get('/jobs/my-applications'),
    {
      enabled: !!user,
      staleTime: 5 * 60 * 1000,
      onSuccess: data => {
        // Flatten application structure: bring status to top level
        const formattedApps = data?.data?.data?.applications.map(app => ({
          ...app,
          status: app.application.status,
          appliedAt: app.application.appliedAt,
          coverLetter: app.application.coverLetter
        }))
        setLocalApplications(formattedApps || [])
      }
    }
  )

  // Apply to job mutation
  const applyMutation = useMutation(
    (jobId) => api.post(`/jobs/${jobId}/apply`, { coverLetter: '' }),
    {
      onSuccess: (res, jobId) => {
        toast.success('Applied successfully!')
        const appliedJob = jobs.find(j => j._id === jobId)
        if (!appliedJob) return
        setLocalApplications(prev => [
          ...prev,
          {
            _id: res.data?.data?.application?._id || jobId, 
            job: appliedJob,
            status: 'applied',
            appliedAt: new Date().toISOString(),
            coverLetter: ''
          }
        ])
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Failed to apply')
      }
    }
  )

  // Delete job mutation
  const deleteJobMutation = useMutation(
    (jobId) => api.delete(`/jobs/${jobId}`),
    {
      onSuccess: () => {
        toast.success('Job deleted successfully!')
        queryClient.invalidateQueries('jobs')
        queryClient.invalidateQueries(['applications', user._id])
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Failed to delete job')
      }
    }
  )

  if (jobsLoading || appsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  // Filter available jobs (jobs user has NOT applied to)
  const filteredAvailableJobs = jobs
    .filter(job => !localApplications.some(app => app.job._id === job._id))
    .filter(job => filters.search ? job.title.toLowerCase().includes(filters.search.toLowerCase()) : true)

  // Filter user's applications
  const filteredApplications = localApplications
    .filter(app => filters.status ? app.status === filters.status : true)
    .filter(app => filters.search ? app.job.title.toLowerCase().includes(filters.search.toLowerCase()) : true)

  // Helper functions
  const getStatusColor = (status) => {
    switch (status) {
      case 'applied': return 'bg-blue-100 text-blue-800'
      case 'reviewed': return 'bg-yellow-100 text-yellow-800'
      case 'interviewed': return 'bg-purple-100 text-purple-800'
      case 'accepted': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'applied': return <ClockIcon className="w-4 h-4" />
      case 'reviewed': return <Eye className="w-4 h-4" />
      case 'interviewed': return <Calendar className="w-4 h-4" />
      case 'accepted': return <CheckCircle className="w-4 h-4" />
      case 'rejected': return <XCircle className="w-4 h-4" />
      default: return <ClockIcon className="w-4 h-4" />
    }
  }

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Not specified'
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`
    if (min) return `$${min.toLocaleString()}+`
    if (max) return `Up to $${max.toLocaleString()}`
    return 'Not specified'
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search jobs..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="applied">Applied</option>
              <option value="reviewed">Reviewed</option>
              <option value="interviewed">Interviewed</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Available Jobs */}
        <div className="mb-12">
          <h1 className="text-3xl font-bold mb-4">Available Jobs</h1>
          {filteredAvailableJobs.length === 0 ? (
            <p className="text-gray-600">No jobs available to apply.</p>
          ) : (
            <div className="space-y-4">
              {filteredAvailableJobs.map(job => (
                <div key={job._id} className="card flex justify-between items-center p-4">
                  <div>
                    <h3 className="text-lg font-semibold">{job.title}</h3>
                    <p className="text-gray-600">{job.company || 'Company not specified'} - {job.location || 'Location not specified'}</p>
                    <p className="text-gray-600">{formatSalary(job.budget?.min, job.budget?.max)}</p>
                  </div>
                  <button
                    onClick={() => applyMutation.mutate(job._id)}
                    className="px-4 py-2 rounded bg-primary-600 text-white"
                  >
                    Apply Now
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Applications */}
        <div>
          <h1 className="text-3xl font-bold mb-4">My Jobs / Applications</h1>
          {filteredApplications.length === 0 ? (
            <p className="text-gray-600">You haven’t posted or applied to any jobs yet.</p>
          ) : (
            <div className="space-y-4">
              {filteredApplications.map(app => (
                <div key={app._id} className="card p-4 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-semibold">{app.job.title}</h3>
                    <p className="text-gray-600">{app.job.company || 'Company not specified'} - {app.job.location || 'Location not specified'}</p>
                    <p className={`inline-flex items-center px-2 py-1 rounded-full text-sm font-medium ${getStatusColor(app.status)}`}>
                      {getStatusIcon(app.status)}
                      <span className="ml-1 capitalize">{app.status}</span>
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Link
                      to={`/jobs/${app.job._id}`}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      View Job
                    </Link>

                    <Link
                      to={`/jobs/edit/${app.job._id}`}
                      className="px-4 py-2 border border-yellow-400 text-yellow-600 rounded-lg hover:bg-yellow-50 transition-colors flex items-center"
                    >
                      <Edit2 className="w-4 h-4 mr-1" /> Edit
                    </Link>

                    <button
                      onClick={() => {
                        if (window.confirm('Are you sure you want to delete this job?')) {
                          deleteJobMutation.mutate(app.job._id)
                        }
                      }}
                      className="px-4 py-2 border border-red-400 text-red-600 rounded-lg hover:bg-red-50 transition-colors flex items-center"
                    >
                      <Trash2 className="w-4 h-4 mr-1" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default Applications
