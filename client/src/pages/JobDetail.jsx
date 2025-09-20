import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { toast } from 'react-hot-toast'
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  DollarSign, 
  Users, 
  Calendar,
  Building,
  ExternalLink,
  Star,
  CheckCircle,
  AlertCircle,
  Loader,
  ArrowLeft,
  Send,
  Heart,
  Share2,
  Bookmark,
  BookmarkCheck,
  User
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useWeb3 } from '../contexts/Web3Context'
import api from '../services/api'

const JobDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { isConnected } = useWeb3()
  
  const [matchScore, setMatchScore] = useState(null)
  const [isCalculatingMatch, setIsCalculatingMatch] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [isApplying, setIsApplying] = useState(false)

  // Fetch job details
  const { data: jobData, isLoading: jobLoading, error: jobError } = useQuery(
    ['job', id],
    () => api.get(`/jobs/${id}`),
    {
      staleTime: 5 * 60 * 1000
    }
  )

  const job = jobData?.data?.data?.job

  // Calculate match score when job loads
  useEffect(() => {
    const calculateMatch = async () => {
      if (!job || !user) return

      setIsCalculatingMatch(true)
      try {
        const response = await api.post('/ai/match-jobs', {
          jobId: job._id,
          userId: user._id,
          limit: 1
        })
        
        const match = response.data.data.matches[0]
        if (match) {
          setMatchScore(match.score)
        }
      } catch (error) {
        console.error('Error calculating match score:', error)
      } finally {
        setIsCalculatingMatch(false)
      }
    }

    calculateMatch()
  }, [job, user])

  // Apply for job mutation
  const applyMutation = useMutation(
    async () => {
      const response = await api.post(`/jobs/${id}/apply`)
      return response.data
    },
    {
      onSuccess: (data) => {
        toast.success('Application submitted successfully!')
        queryClient.invalidateQueries(['job', id])
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to apply for job')
      }
    }
  )

  // Bookmark job mutation
  const bookmarkMutation = useMutation(
    async () => {
      const response = await api.post(`/jobs/${id}/bookmark`)
      return response.data
    },
    {
      onSuccess: (data) => {
        setIsBookmarked(!isBookmarked)
        toast.success(isBookmarked ? 'Removed from bookmarks' : 'Added to bookmarks')
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to bookmark job')
      }
    }
  )

  const handleApply = async () => {
    if (!user) {
      toast.error('Please log in to apply for this job')
      return
    }

    setIsApplying(true)
    try {
      await applyMutation.mutateAsync()
    } finally {
      setIsApplying(false)
    }
  }

  const handleBookmark = () => {
    if (!user) {
      toast.error('Please log in to bookmark jobs')
      return
    }
    bookmarkMutation.mutate()
  }

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Not specified'
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`
    if (min) return `$${min.toLocaleString()}+`
    if (max) return `Up to $${max.toLocaleString()}`
    return 'Not specified'
  }

  const getJobTypeColor = (type) => {
    switch (type) {
      case 'full-time':
        return 'bg-green-100 text-green-800'
      case 'part-time':
        return 'bg-blue-100 text-blue-800'
      case 'contract':
        return 'bg-purple-100 text-purple-800'
      case 'freelance':
        return 'bg-orange-100 text-orange-800'
      case 'internship':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getExperienceColor = (level) => {
    switch (level) {
      case 'entry':
        return 'bg-green-100 text-green-800'
      case 'junior':
        return 'bg-blue-100 text-blue-800'
      case 'mid':
        return 'bg-yellow-100 text-yellow-800'
      case 'senior':
        return 'bg-orange-100 text-orange-800'
      case 'lead':
        return 'bg-red-100 text-red-800'
      case 'executive':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (jobLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card">
            <div className="flex items-center justify-center py-12">
              <Loader className="w-8 h-8 animate-spin text-primary-600" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (jobError || !job) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card">
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Job Not Found
              </h2>
              <p className="text-gray-600 mb-4">
                The job you're looking for doesn't exist or has been removed.
              </p>
              <Link
                to="/jobs"
                className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Jobs
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <div className="card">
              {/* Header */}
              <div className="mb-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                      {job.title}
                    </h1>
                    <div className="flex items-center text-gray-600 mb-4">
                      <Building className="w-4 h-4 mr-2" />
                      <span>{job.company || 'Company not specified'}</span>
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleBookmark}
                      className="p-2 text-gray-400 hover:text-primary-600 transition-colors"
                      title={isBookmarked ? 'Remove from bookmarks' : 'Add to bookmarks'}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="w-5 h-5 text-primary-600" />
                      ) : (
                        <Bookmark className="w-5 h-5" />
                      )}
                    </button>
                    <button
                      onClick={() => {
                        navigator.share({
                          title: job.title,
                          url: window.location.href
                        }).catch(() => {
                          navigator.clipboard.writeText(window.location.href)
                          toast.success('Link copied to clipboard')
                        })
                      }}
                      className="p-2 text-gray-400 hover:text-primary-600 transition-colors"
                      title="Share job"
                    >
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Job Tags */}
                <div className="flex flex-wrap gap-2 mb-6">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getJobTypeColor(job.jobType)}`}>
                    {job.jobType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getExperienceColor(job.experienceLevel)}`}>
                    {job.experienceLevel.replace(/\b\w/g, l => l.toUpperCase())} Level
                  </span>
                  {job.isRemote && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                      Remote
                    </span>
                  )}
                </div>

                {/* Match Score */}
                {matchScore !== null && (
                  <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Star className="w-5 h-5 text-yellow-500 mr-2" />
                        <div>
                          <h3 className="text-sm font-medium text-gray-900">
                            Your Match Score
                          </h3>
                          <p className="text-sm text-gray-600">
                            Based on your skills and experience
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary-600">
                          {Math.round(matchScore)}%
                        </div>
                        <div className="text-sm text-gray-500">
                          {matchScore >= 80 ? 'Excellent Match' : 
                           matchScore >= 60 ? 'Good Match' : 
                           matchScore >= 40 ? 'Fair Match' : 'Low Match'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Job Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="flex items-center">
                  <MapPin className="w-5 h-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Location</p>
                    <p className="text-sm text-gray-600">
                      {job.location || 'Not specified'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center">
                  <DollarSign className="w-5 h-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Salary</p>
                    <p className="text-sm text-gray-600">
                      {formatSalary(job.minBudget, job.maxBudget)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center">
                  <Calendar className="w-5 h-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Posted</p>
                    <p className="text-sm text-gray-600">
                      {new Date(job.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center">
                  <Users className="w-5 h-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Applications</p>
                    <p className="text-sm text-gray-600">
                      {job.applicationCount || 0} applicants
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Job Description</h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{job.description}</p>
                </div>
              </div>

              {/* Requirements */}
              {job.requirements && (
                <div className="mb-8">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Requirements</h2>
                  <div className="prose max-w-none">
                    <p className="text-gray-700 whitespace-pre-wrap">{job.requirements}</p>
                  </div>
                </div>
              )}

              {/* Skills */}
              {job.skills && job.skills.length > 0 && (
                <div className="mb-8">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Required Skills</h2>
                  <div className="flex flex-wrap gap-2">
                    {job.skills.map(skill => (
                      <span
                        key={skill}
                        className="px-3 py-1 bg-gray-100 text-gray-800 text-sm rounded-full"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              {/* Apply Button */}
              <div className="card mb-6">
                <div className="text-center">
                  {user ? (
                    job.applied ? (
                      <div className="flex items-center justify-center text-green-600 mb-4">
                        <CheckCircle className="w-5 h-5 mr-2" />
                        <span className="font-medium">Already Applied</span>
                      </div>
                    ) : (
                      <button
                        onClick={handleApply}
                        disabled={isApplying}
                        className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                      >
                        {isApplying ? (
                          <>
                            <Loader className="w-5 h-5 mr-2 animate-spin" />
                            Applying...
                          </>
                        ) : (
                          <>
                            <Send className="w-5 h-5 mr-2" />
                            Apply Now
                          </>
                        )}
                      </button>
                    )
                  ) : (
                    <Link
                      to="/login"
                      className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center"
                    >
                      <Send className="w-5 h-5 mr-2" />
                      Login to Apply
                    </Link>
                  )}
                </div>

                {/* Quick Stats */}
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-2xl font-bold text-gray-900">
                        {job.applicationCount || 0}
                      </div>
                      <div className="text-sm text-gray-600">Applications</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-gray-900">
                        {job.views || 0}
                      </div>
                      <div className="text-sm text-gray-600">Views</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Company Info */}
              {job.company && (
                <div className="card mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">About the Company</h3>
                  <div className="flex items-center mb-4">
                    <Building className="w-8 h-8 text-gray-400 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">{job.company}</p>
                      <p className="text-sm text-gray-600">Company</p>
                    </div>
                  </div>
                  {job.companyWebsite && (
                    <a
                      href={job.companyWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-primary-600 hover:text-primary-700 text-sm"
                    >
                      Visit Website
                      <ExternalLink className="w-4 h-4 ml-1" />
                    </a>
                  )}
                </div>
              )}

              {/* Posted By */}
              {job.postedBy && (
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Posted By</h3>
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                      <User className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{job.postedBy.name}</p>
                      <p className="text-sm text-gray-600">Posted {new Date(job.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <Link
                    to={`/profile/${job.postedBy._id}`}
                    className="inline-flex items-center text-primary-600 hover:text-primary-700 text-sm mt-2"
                  >
                    View Profile
                    <ExternalLink className="w-4 h-4 ml-1" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default JobDetail 