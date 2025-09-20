import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from 'react-query'
import { toast } from 'react-hot-toast'
import { 
  User, 
  Mail, 
  MapPin, 
  Link as LinkIcon, 
  Briefcase, 
  FileText,
  Zap,
  CheckCircle,
  AlertCircle,
  Loader,
  Edit,
  Save,
  X,
  Plus,
  ExternalLink
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useWeb3 } from '../contexts/Web3Context'
import api from '../services/api'

const Profile = () => {
  const { id } = useParams()
  const { user: currentUser } = useAuth()
  const { isConnected, account, connectWallet } = useWeb3()
  const queryClient = useQueryClient()
  
  const [isEditing, setIsEditing] = useState(false)
  const [isExtractingSkills, setIsExtractingSkills] = useState(false)
  const [extractedSkills, setExtractedSkills] = useState([])
  const [isConnectingWallet, setIsConnectingWallet] = useState(false)

  // Check if viewing own profile
  const isOwnProfile = !id || id === currentUser?._id

  // Fetch profile data
  const { data: profileData, isLoading: profileLoading } = useQuery(
    ['profile', id || currentUser?._id],
    () => api.get(`/profiles/${id || currentUser?._id}`),
    {
      enabled: !!(id || currentUser?._id),
      staleTime: 5 * 60 * 1000
    }
  )

  const profile = profileData?.data?.data?.profile || currentUser

  // Form setup
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isValid }
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      name: profile?.name || '',
      bio: profile?.bio || '',
      location: profile?.location || '',
      linkedinUrl: profile?.linkedinUrl || '',
      skills: profile?.skills || []
    }
  })

  // Update form when profile data loads
  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name || '',
        bio: profile.bio || '',
        location: profile.location || '',
        linkedinUrl: profile.linkedinUrl || '',
        skills: profile.skills || []
      })
    }
  }, [profile, reset])

  const bio = watch('bio')

  // Extract skills from bio
  useEffect(() => {
    const extractSkills = async () => {
      if (!bio || bio.length < 20) {
        setExtractedSkills([])
        return
      }

      setIsExtractingSkills(true)
      try {
        const response = await api.post('/ai/extract-skills', { text: bio })
        setExtractedSkills(response.data.data.skills)
      } catch (error) {
        console.error('Error extracting skills:', error)
      } finally {
        setIsExtractingSkills(false)
      }
    }

    const timeoutId = setTimeout(extractSkills, 1000)
    return () => clearTimeout(timeoutId)
  }, [bio])

  // Update profile mutation
  const updateProfileMutation = useMutation(
    async (profileData) => {
      const response = await api.put(`/profiles/${profile._id}`, profileData)
      return response.data
    },
    {
      onSuccess: (data) => {
        toast.success('Profile updated successfully!')
        queryClient.invalidateQueries(['profile'])
        setIsEditing(false)
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update profile')
      }
    }
  )

  // Connect wallet mutation
  const connectWalletMutation = useMutation(
    async (walletData) => {
      const response = await api.post('/blockchain/connect', walletData)
      return response.data
    },
    {
      onSuccess: (data) => {
        toast.success('Wallet connected successfully!')
        queryClient.invalidateQueries(['profile'])
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to connect wallet')
      }
    }
  )

  // Handle profile update
  const onSubmit = async (data) => {
    try {
      await updateProfileMutation.mutateAsync(data)
    } catch (error) {
      console.error('Error updating profile:', error)
    }
  }

  // Handle wallet connection
  const handleConnectWallet = async () => {
    if (!isConnected) {
      await connectWallet()
      return
    }

    setIsConnectingWallet(true)
    try {
      // Sign message for wallet verification
      const message = `Connect wallet to RIZE Job Portal\nUser ID: ${profile._id}\nTimestamp: ${Date.now()}`
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, account]
      })

      await connectWalletMutation.mutateAsync({
        walletAddress: account,
        signature,
        message
      })
    } catch (error) {
      console.error('Error connecting wallet:', error)
      toast.error('Failed to connect wallet')
    } finally {
      setIsConnectingWallet(false)
    }
  }

  const addSkill = (skill) => {
    const currentSkills = watch('skills') || []
    if (!currentSkills.includes(skill)) {
      setValue('skills', [...currentSkills, skill])
    }
  }

  const removeSkill = (skillToRemove) => {
    const currentSkills = watch('skills') || []
    setValue('skills', currentSkills.filter(skill => skill !== skillToRemove))
  }

  if (profileLoading) {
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

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card">
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Profile Not Found
              </h2>
              <p className="text-gray-600">
                The profile you're looking for doesn't exist.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="card">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {isOwnProfile ? 'My Profile' : `${profile.name}'s Profile`}
              </h1>
              <p className="text-gray-600 mt-2">
                {isOwnProfile ? 'Manage your professional profile' : 'Professional profile'}
              </p>
            </div>

            {isOwnProfile && (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {isEditing ? (
                  <>
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </>
                ) : (
                  <>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Profile
                  </>
                )}
              </button>
            )}
          </div>

          {/* Wallet Connection Status */}
          {isOwnProfile && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Zap className="w-5 h-5 text-blue-600 mr-2" />
                  <div>
                    <h3 className="text-sm font-medium text-blue-800">
                      Wallet Connection
                    </h3>
                    <p className="text-sm text-blue-700">
                      {profile.walletAddress ? 'Connected' : 'Not connected'}
                    </p>
                  </div>
                </div>
                
                {!profile.walletAddress && (
                  <button
                    onClick={handleConnectWallet}
                    disabled={isConnectingWallet}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center"
                  >
                    {isConnectingWallet ? (
                      <>
                        <Loader className="w-4 h-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Connect Wallet
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  {...register('name', { 
                    required: 'Name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' }
                  })}
                  disabled={!isEditing}
                  className="form-input disabled:bg-gray-100"
                  placeholder="Enter your full name"
                />
                {errors.name && (
                  <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  {...register('location')}
                  disabled={!isEditing}
                  className="form-input disabled:bg-gray-100"
                  placeholder="e.g., New York, NY"
                />
              </div>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bio *
              </label>
              <textarea
                {...register('bio', { 
                  required: 'Bio is required',
                  minLength: { value: 20, message: 'Bio must be at least 20 characters' }
                })}
                disabled={!isEditing}
                rows={4}
                className="form-textarea disabled:bg-gray-100"
                placeholder="Tell us about yourself, your experience, and what you're looking for..."
              />
              {errors.bio && (
                <p className="text-red-500 text-sm mt-1">{errors.bio.message}</p>
              )}
            </div>

            {/* LinkedIn URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                LinkedIn URL
              </label>
              <div className="relative">
                <input
                  type="url"
                  {...register('linkedinUrl', {
                    pattern: {
                      value: /^https?:\/\/(www\.)?linkedin\.com\/in\/.+/,
                      message: 'Please enter a valid LinkedIn profile URL'
                    }
                  })}
                  disabled={!isEditing}
                  className="form-input disabled:bg-gray-100 pl-10"
                  placeholder="https://linkedin.com/in/your-profile"
                />
                <LinkIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
              {errors.linkedinUrl && (
                <p className="text-red-500 text-sm mt-1">{errors.linkedinUrl.message}</p>
              )}
            </div>

            {/* Skills Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Skills
              </label>
              
              {/* AI Extracted Skills */}
              {isEditing && extractedSkills.length > 0 && (
                <div className="mb-4">
                  <div className="flex items-center mb-2">
                    <FileText className="w-4 h-4 text-blue-600 mr-2" />
                    <span className="text-sm font-medium text-gray-700">
                      AI Extracted Skills
                    </span>
                    {isExtractingSkills && (
                      <Loader className="w-4 h-4 ml-2 animate-spin" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {extractedSkills.map(skill => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => addSkill(skill)}
                        className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full hover:bg-blue-200 transition-colors"
                      >
                        + {skill}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected Skills */}
              <div className="flex flex-wrap gap-2 mb-4">
                {(watch('skills') || []).map(skill => (
                  <span
                    key={skill}
                    className="px-3 py-1 bg-primary-100 text-primary-800 text-sm rounded-full flex items-center"
                  >
                    {skill}
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="ml-2 text-primary-600 hover:text-primary-800"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>

              {/* Manual Skill Input */}
              {isEditing && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add a skill..."
                    className="flex-1 form-input"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        const skill = e.target.value.trim()
                        if (skill) {
                          addSkill(skill)
                          e.target.value = ''
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      const input = e.target.previousSibling
                      const skill = input.value.trim()
                      if (skill) {
                        addSkill(skill)
                        input.value = ''
                      }
                    }}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Contact Information */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center">
                  <Mail className="w-5 h-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Email</p>
                    <p className="text-sm text-gray-600">{profile.email}</p>
                  </div>
                </div>

                {profile.walletAddress && (
                  <div className="flex items-center">
                    <Zap className="w-5 h-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Wallet Address</p>
                      <p className="text-sm text-gray-600 font-mono">
                        {profile.walletAddress.slice(0, 6)}...{profile.walletAddress.slice(-4)}
                      </p>
                    </div>
                  </div>
                )}

                {profile.linkedinUrl && (
                  <div className="flex items-center">
                    <LinkIcon className="w-5 h-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">LinkedIn</p>
                      <a
                        href={profile.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
                      >
                        View Profile
                        <ExternalLink className="w-3 h-3 ml-1" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            {isEditing && (
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isValid || updateProfileMutation.isLoading}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
                >
                  {updateProfileMutation.isLoading ? (
                    <>
                      <Loader className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}

export default Profile 