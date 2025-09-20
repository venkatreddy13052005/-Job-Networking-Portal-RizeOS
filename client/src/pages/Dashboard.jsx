import { useAuth } from '../contexts/AuthContext'

const Dashboard = () => {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600">
            Here's what's happening with your job search
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Applications
            </h3>
            <p className="text-3xl font-bold text-primary-600">
              {user?.stats?.jobsApplied || 0}
            </p>
            <p className="text-sm text-gray-600">
              Total applications submitted
            </p>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Jobs Posted
            </h3>
            <p className="text-3xl font-bold text-primary-600">
              {user?.stats?.jobsPosted || 0}
            </p>
            <p className="text-sm text-gray-600">
              Jobs you've posted
            </p>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Connections
            </h3>
            <p className="text-3xl font-bold text-primary-600">
              {user?.stats?.connections || 0}
            </p>
            <p className="text-sm text-gray-600">
              Professional connections
            </p>
          </div>
        </div>

        <div className="mt-8">
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Dashboard Coming Soon
            </h2>
            <p className="text-gray-600">
              This dashboard will include job recommendations, application tracking, 
              and AI-powered insights to help you advance your career.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard 