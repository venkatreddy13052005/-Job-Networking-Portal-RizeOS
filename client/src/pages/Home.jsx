import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from 'react-query'
import { 
  Briefcase, 
  Users, 
  TrendingUp, 
  Zap,
  Search,
  MapPin,
  DollarSign,
  Clock,
  ArrowRight,
  Star,
  CheckCircle
} from 'lucide-react'
import api from '../services/api'
import JobCard from '../components/JobCard'

const Home = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [location, setLocation] = useState('')

  // Fetch recent jobs
  const { data: jobsData, isLoading: jobsLoading } = useQuery(
    ['jobs', 'recent'],
    () => api.get('/jobs?limit=6&sortBy=createdAt&sortOrder=desc'),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  )

  const jobs = jobsData?.data?.data?.jobs || []

  const features = [
    {
      icon: Briefcase,
      title: 'AI-Powered Job Matching',
      description: 'Our advanced AI analyzes your skills and preferences to find the perfect job matches.'
    },
    {
      icon: Users,
      title: 'Professional Network',
      description: 'Connect with industry professionals and build meaningful relationships.'
    },
    {
      icon: TrendingUp,
      title: 'Career Growth',
      description: 'Track your progress and discover opportunities for advancement.'
    },
    {
      icon: Zap,
      title: 'Web3 Payments',
      description: 'Secure blockchain payments for job postings and premium features.'
    }
  ]

  const stats = [
    { label: 'Active Jobs', value: '1,234', icon: Briefcase },
    { label: 'Companies', value: '567', icon: Users },
    { label: 'Success Rate', value: '98%', icon: TrendingUp },
    { label: 'User Satisfaction', value: '4.9/5', icon: Star }
  ]

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="gradient-bg py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Find Your Dream Job with
              <span className="text-primary-600"> Web3</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              The next-generation job portal powered by AI and blockchain technology. 
              Connect with opportunities, build your network, and advance your career.
            </p>
            
            {/* Search Bar */}
            <div className="max-w-2xl mx-auto mb-8">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Job title, keywords, or company"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div className="flex-1 relative">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <Link
                  to={`/jobs?search=${searchTerm}&location=${location}`}
                  className="btn btn-primary btn-lg"
                >
                  Search Jobs
                </Link>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn btn-primary btn-lg">
                Get Started
              </Link>
              <Link to="/jobs" className="btn btn-outline btn-lg">
                Browse Jobs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon
              return (
                <div key={index} className="text-center">
                  <div className="flex justify-center mb-2">
                    <Icon className="w-8 h-8 text-primary-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                  <div className="text-sm text-gray-600">{stat.label}</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose RIZE?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We combine cutting-edge technology with human-centered design to create 
              the best job search experience.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div key={index} className="card text-center">
                  <div className="flex justify-center mb-4">
                    <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                      <Icon className="w-6 h-6 text-primary-600" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600">
                    {feature.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Recent Jobs Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                Recent Job Opportunities
              </h2>
              <p className="text-gray-600">
                Discover the latest opportunities from top companies
              </p>
            </div>
            <Link
              to="/jobs"
              className="btn btn-outline"
            >
              View All Jobs
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>

          {jobsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, index) => (
                <div key={index} className="card animate-pulse">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded mb-4"></div>
                  <div className="flex gap-2">
                    <div className="h-6 bg-gray-200 rounded w-16"></div>
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          )}

          {jobs.length === 0 && !jobsLoading && (
            <div className="text-center py-12">
              <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No jobs available
              </h3>
              <p className="text-gray-600">
                Check back later for new opportunities
              </p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Start Your Journey?
          </h2>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            Join thousands of professionals who have found their dream jobs through RIZE.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn bg-white text-primary-600 hover:bg-gray-50">
              Create Account
            </Link>
            <Link to="/jobs" className="btn btn-outline border-white text-white hover:bg-white hover:text-primary-600">
              Browse Jobs
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home 