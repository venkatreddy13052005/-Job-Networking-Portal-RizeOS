import { Link } from 'react-router-dom'
import { MapPin, DollarSign, Clock, Building, Star } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const JobCard = ({ job }) => {
  const formatSalary = (min, max, currency) => {
    const format = (amount) => {
      if (amount >= 1000000) {
        return `$${(amount / 1000000).toFixed(1)}M`
      } else if (amount >= 1000) {
        return `$${(amount / 1000).toFixed(0)}K`
      }
      return `$${amount}`
    }
    
    if (min === max) {
      return format(min)
    }
    return `${format(min)} - ${format(max)}`
  }

  const getJobTypeColor = (type) => {
    switch (type) {
      case 'full-time':
        return 'bg-success-100 text-success-800'
      case 'part-time':
        return 'bg-warning-100 text-warning-800'
      case 'contract':
        return 'bg-primary-100 text-primary-800'
      case 'freelance':
        return 'bg-secondary-100 text-secondary-800'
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
        return 'bg-purple-100 text-purple-800'
      case 'executive':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <Link to={`/jobs/${job._id}`} className="block">
      <div className={`job-card ${job.isFeatured ? 'job-card-featured' : ''} ${job.isUrgent ? 'job-card-urgent' : ''}`}>
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <Building className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 line-clamp-1">
                {job.title}
              </h3>
              <p className="text-sm text-gray-600">
                {job.company}
              </p>
            </div>
          </div>
          
          {/* Featured/Urgent badges */}
          <div className="flex space-x-1">
            {job.isFeatured && (
              <span className="badge badge-primary text-xs">
                Featured
              </span>
            )}
            {job.isUrgent && (
              <span className="badge badge-error text-xs">
                Urgent
              </span>
            )}
          </div>
        </div>

        {/* Job details */}
        <div className="space-y-3 mb-4">
          {/* Location */}
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="w-4 h-4 mr-2" />
            <span>{job.location}</span>
            {job.isRemote && (
              <span className="ml-2 badge badge-success text-xs">
                Remote
              </span>
            )}
          </div>

          {/* Salary */}
          <div className="flex items-center text-sm text-gray-600">
            <DollarSign className="w-4 h-4 mr-2" />
            <span>
              {formatSalary(job.budget.min, job.budget.max, job.budget.currency)}
            </span>
          </div>

          {/* Job type and experience */}
          <div className="flex items-center space-x-2">
            <span className={`badge ${getJobTypeColor(job.jobType)}`}>
              {job.jobType.replace('-', ' ')}
            </span>
            <span className={`badge ${getExperienceColor(job.experienceLevel)}`}>
              {job.experienceLevel}
            </span>
          </div>
        </div>

        {/* Skills */}
        {job.skills && job.skills.length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {job.skills.slice(0, 3).map((skill, index) => (
                <span key={index} className="skill-tag">
                  {skill}
                </span>
              ))}
              {job.skills.length > 3 && (
                <span className="text-xs text-gray-500">
                  +{job.skills.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center">
              <Clock className="w-4 h-4 mr-1" />
              <span>{formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</span>
            </div>
            
            {/* Posted by */}
            {job.postedBy && (
              <div className="flex items-center">
                <div className="w-5 h-5 bg-gray-200 rounded-full flex items-center justify-center mr-1">
                  <span className="text-xs font-medium text-gray-600">
                    {job.postedBy.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span>{job.postedBy.name}</span>
                {job.postedBy.isVerified && (
                  <Star className="w-3 h-3 text-primary-500 ml-1" />
                )}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="flex items-center space-x-3 text-sm text-gray-500">
            {job.stats?.applications > 0 && (
              <span>{job.stats.applications} applications</span>
            )}
            {job.stats?.views > 0 && (
              <span>{job.stats.views} views</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}

export default JobCard 