import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from 'react-query'
import { toast } from 'react-hot-toast'
import { 
  Users, 
  Briefcase, 
  MapPin, 
  Star,
  UserPlus,
  MessageCircle,
  ExternalLink,
  Loader,
  AlertCircle,
  Filter,
  Search,
  TrendingUp,
  Zap,
  CheckCircle,
  Clock
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'

const Network = () => {
  const { user } = useAuth()
  const [filters, setFilters] = useState({
    category: '',
    search: ''
  })

  // Fetch AI-powered suggestions
  const { data: suggestionsData, isLoading: suggestionsLoading } = useQuery(
    ['ai-suggestions', user?._id],
    () => api.post('/ai/suggestions', { userId: user?._id }),
    {
      enabled: !!user,
      staleTime: 10 * 60 * 1000 // 10 minutes
    }
  )

  // Fetch recommended jobs
  const { data: jobsData, isLoading: jobsLoading } = useQuery(
    ['ai-match-jobs', user?._id],
    () => api.post('/ai/match-jobs', { userId: user?._id, limit: 6 }),
    {
      enabled: !!user,
      staleTime: 5 * 60 * 1000
    }
  )

  // Fetch recommended connections
  const { data: connectionsData, isLoading: connectionsLoading } = useQuery(
    ['ai-connections', user?._id],
    () => api.get('/profiles/recommended-connections'),
    {
      enabled: !!user,
      staleTime: 10 * 60 * 1000
    }
  )

  const suggestions = suggestionsData?.data?.data?.suggestions || []
  const recommendedJobs = jobsData?.data?.data?.matches || []
  const recommendedConnections = connectionsData?.data?.data?.connections || []

  const filteredSuggestions = suggestions.filter(suggestion => {
    if (filters.category && suggestion.category !== filters.category) return false
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase()
      return suggestion.title.toLowerCase().includes(searchTerm) || 
             suggestion.description.toLowerCase().includes(searchTerm)
    }
    return true
  })

  const getCategoryColor = (category) => {
    switch (category) {
      case 'job':
        return 'bg-blue-100 text-blue-800'
      case 'connection':
        return 'bg-green-100 text-green-800'
      case 'skill':
        return 'bg-purple-100 text-purple-800'
      case 'trend':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'job':
        return <Briefcase className="w-4 h-4" />
      case 'connection':
        return <Users className="w-4 h-4" />
      case 'skill':
        return <Star className="w-4 h-4" />
      case 'trend':
        return <TrendingUp className="w-4 h-4" />
      default:
        return <Zap className="w-4 h-4" />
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
          <div className="card">
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Login Required
              </h2>
              <p className="text-gray-600 mb-4">
                Please log in to view your personalized network and recommendations.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            My Network
          </h1>
          <p className="text-gray-600">
            AI-powered recommendations for jobs, connections, and career growth
          </p>
        </div>

        {/* Filters */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search recommendations..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={filters.category}
                onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Categories</option>
                <option value="job">Jobs</option>
                <option value="connection">Connections</option>
                <option value="skill">Skills</option>
                <option value="trend">Trends</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* AI Suggestions */}
          <div className="lg:col-span-2">
            <div className="card mb-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  AI Recommendations
                </h2>
                <div className="flex items-center text-sm text-gray-500">
                  <Zap className="w-4 h-4 mr-1" />
                  Powered by AI
                </div>
              </div>

              {suggestionsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader className="w-8 h-8 animate-spin text-primary-600" />
                </div>
              ) : filteredSuggestions.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Recommendations Yet
                  </h3>
                  <p className="text-gray-600">
                    Complete your profile to get personalized recommendations.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSuggestions.map((suggestion, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center mr-3 ${getCategoryColor(suggestion.category)}`}>
                            {getCategoryIcon(suggestion.category)}
                            <span className="ml-1 capitalize">{suggestion.category}</span>
                          </span>
                          <span className="text-sm text-gray-500">
                            {suggestion.confidence}% match
                          </span>
                        </div>
                        <Star className="w-4 h-4 text-yellow-500" />
                      </div>
                      
                      <h3 className="font-semibold text-gray-900 mb-2">
                        {suggestion.title}
                      </h3>
                      <p className="text-gray-600 text-sm mb-3">
                        {suggestion.description}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          {suggestion.category === 'job' && (
                            <>
                              <span>{suggestion.location}</span>
                              <span>{formatSalary(suggestion.minSalary, suggestion.maxSalary)}</span>
                            </>
                          )}
                          {suggestion.category === 'connection' && (
                            <span>{suggestion.mutualConnections} mutual connections</span>
                          )}
                        </div>
                        
                        <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                          {suggestion.category === 'job' ? 'View Job' : 
                           suggestion.category === 'connection' ? 'Connect' : 
                           'Learn More'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recommended Jobs */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  Recommended Jobs
                </h2>
                <Link
                  to="/jobs"
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View All Jobs
                </Link>
              </div>

              {jobsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader className="w-8 h-8 animate-spin text-primary-600" />
                </div>
              ) : recommendedJobs.length === 0 ? (
                <div className="text-center py-12">
                  <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Job Recommendations
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Update your skills and preferences to get job recommendations.
                  </p>
                  <Link
                    to="/profile"
                    className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                  >
                    Update Profile
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recommendedJobs.map((job) => (
                    <div key={job.job._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900 mb-1">
                            <Link 
                              to={`/jobs/${job.job._id}`}
                              className="hover:text-primary-600 transition-colors"
                            >
                              {job.job.title}
                            </Link>
                          </h3>
                          <div className="flex items-center text-gray-600 text-sm mb-1">
                            <Briefcase className="w-4 h-4 mr-1" />
                            <span>{job.job.company || 'Company not specified'}</span>
                          </div>
                          <div className="flex items-center text-gray-600 text-sm">
                            <MapPin className="w-4 h-4 mr-1" />
                            <span>{job.job.location || 'Location not specified'}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-primary-600">
                            {Math.round(job.score)}%
                          </div>
                          <div className="text-xs text-gray-500">Match</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-600">
                          {formatSalary(job.job.minBudget, job.job.maxBudget)}
                        </div>
                        <Link
                          to={`/jobs/${job.job._id}`}
                          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                        >
                          View Job
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Recommended Connections */}
            <div className="card mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Recommended Connections
              </h3>

              {connectionsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader className="w-6 h-6 animate-spin text-primary-600" />
                </div>
              ) : recommendedConnections.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">
                    No connection recommendations yet
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recommendedConnections.slice(0, 5).map((connection) => (
                    <div key={connection._id} className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-primary-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          <Link 
                            to={`/profile/${connection._id}`}
                            className="hover:text-primary-600 transition-colors"
                          >
                            {connection.name}
                          </Link>
                        </h4>
                        <p className="text-xs text-gray-600 truncate">
                          {connection.title || 'Professional'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button className="p-1 text-gray-400 hover:text-primary-600 transition-colors">
                          <UserPlus className="w-4 h-4" />
                        </button>
                        <button className="p-1 text-gray-400 hover:text-primary-600 transition-colors">
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Network Stats */}
            <div className="card mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Network Statistics
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Profile Views</span>
                  <span className="text-sm font-medium text-gray-900">24</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Connection Requests</span>
                  <span className="text-sm font-medium text-gray-900">3</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Job Applications</span>
                  <span className="text-sm font-medium text-gray-900">12</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Match Rate</span>
                  <span className="text-sm font-medium text-green-600">85%</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Quick Actions
              </h3>
              <div className="space-y-3">
                <Link
                  to="/post-job"
                  className="flex items-center w-full p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Briefcase className="w-5 h-5 text-primary-600 mr-3" />
                  <span className="text-sm font-medium text-gray-900">Post a Job</span>
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center w-full p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Users className="w-5 h-5 text-primary-600 mr-3" />
                  <span className="text-sm font-medium text-gray-900">Update Profile</span>
                </Link>
                <Link
                  to="/jobs"
                  className="flex items-center w-full p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Search className="w-5 h-5 text-primary-600 mr-3" />
                  <span className="text-sm font-medium text-gray-900">Browse Jobs</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Network 