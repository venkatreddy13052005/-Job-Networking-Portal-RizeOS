import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from 'react-query'
import { toast } from 'react-hot-toast'
import { 
  Briefcase, 
  DollarSign, 
  MapPin, 
  Clock, 
  Users, 
  FileText,
  Zap,
  CheckCircle,
  AlertCircle,
  Loader
} from 'lucide-react'
import { useWeb3 } from '../contexts/Web3Context'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'

const PostJob = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { 
    isConnected, 
    account, 
    balance, 
    sendPayment,
    getGasEstimate 
  } = useWeb3()
  
  const [isProcessing, setIsProcessing] = useState(false)
  const [paymentStep, setPaymentStep] = useState('pending') // pending, processing, success, error
  const [gasEstimate, setGasEstimate] = useState(null)
  const [extractedSkills, setExtractedSkills] = useState([])
  const [isExtractingSkills, setIsExtractingSkills] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid }
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      title: '',
      description: '',
      requirements: '',
      location: '',
      jobType: 'full-time',
      experienceLevel: 'mid',
      isRemote: false,
      minBudget: '',
      maxBudget: '',
      skills: []
    }
  })

  const description = watch('description')
  const requirements = watch('requirements')

  // Extract skills from description and requirements
  useEffect(() => {
    const extractSkills = async () => {
      if (!description && !requirements) {
        setExtractedSkills([])
        return
      }

      setIsExtractingSkills(true)
      try {
        const text = `${description} ${requirements}`.trim()
        if (text.length < 10) return

        const response = await api.post('/ai/extract-skills', { text })
        setExtractedSkills(response.data.data.skills)
      } catch (error) {
        console.error('Error extracting skills:', error)
      } finally {
        setIsExtractingSkills(false)
      }
    }

    const timeoutId = setTimeout(extractSkills, 1000)
    return () => clearTimeout(timeoutId)
  }, [description, requirements])

  // Get gas estimate for payment
  useEffect(() => {
    const estimateGas = async () => {
      if (!isConnected || !account) return
      
      try {
        const adminWallet = import.meta.env.VITE_ADMIN_WALLET
        const amount = '0.001' // 0.001 ETH platform fee
        const estimate = await getGasEstimate(amount, adminWallet)
        setGasEstimate(estimate)
      } catch (error) {
        console.error('Error estimating gas:', error)
      }
    }

    estimateGas()
  }, [isConnected, account, getGasEstimate])

  // Post job mutation
  const postJobMutation = useMutation(
    async (jobData) => {
      const response = await api.post('/jobs', jobData)
      return response.data
    },
    {
      onSuccess: (data) => {
        toast.success('Job posted successfully!')
        queryClient.invalidateQueries(['jobs'])
        navigate(`/jobs/${data.data.job._id}`)
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to post job')
        setPaymentStep('error')
      }
    }
  )

  // Handle form submission
  const onSubmit = async (data) => {
    if (!isConnected) {
      toast.error('Please connect your wallet first')
      return
    }

    if (!account) {
      toast.error('No wallet account found')
      return
    }

    setIsProcessing(true)
    setPaymentStep('processing')

    try {
      // Step 1: Process blockchain payment
      const adminWallet = import.meta.env.VITE_ADMIN_WALLET
      const amount = '0.001' // 0.001 ETH platform fee
      
      const paymentResult = await sendPayment(amount, adminWallet)
      
      if (!paymentResult.success) {
        throw new Error(paymentResult.error || 'Payment failed')
      }

      setPaymentStep('success')

      // Step 2: Post job to backend
      const jobData = {
        ...data,
        walletAddress: account,
        paymentTxHash: paymentResult.txHash,
        skills: data.skills.length > 0 ? data.skills : extractedSkills
      }

      await postJobMutation.mutateAsync(jobData)

    } catch (error) {
      console.error('Error posting job:', error)
      toast.error(error.message || 'Failed to post job')
      setPaymentStep('error')
    } finally {
      setIsProcessing(false)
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

  const jobTypes = [
    { value: 'full-time', label: 'Full Time' },
    { value: 'part-time', label: 'Part Time' },
    { value: 'contract', label: 'Contract' },
    { value: 'freelance', label: 'Freelance' },
    { value: 'internship', label: 'Internship' }
  ]

  const experienceLevels = [
    { value: 'entry', label: 'Entry Level' },
    { value: 'junior', label: 'Junior' },
    { value: 'mid', label: 'Mid Level' },
    { value: 'senior', label: 'Senior' },
    { value: 'lead', label: 'Lead' },
    { value: 'executive', label: 'Executive' }
  ]

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Post a Job
              </h1>
              <p className="text-gray-600 mt-2">
                Create a job listing and reach qualified candidates
              </p>
            </div>
            
            {/* Payment Status */}
            <div className="flex items-center space-x-2">
              {paymentStep === 'pending' && (
                <div className="flex items-center text-gray-500">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  <span className="text-sm">Payment Required</span>
                </div>
              )}
              {paymentStep === 'processing' && (
                <div className="flex items-center text-blue-600">
                  <Loader className="w-4 h-4 mr-1 animate-spin" />
                  <span className="text-sm">Processing Payment</span>
                </div>
              )}
              {paymentStep === 'success' && (
                <div className="flex items-center text-green-600">
                  <CheckCircle className="w-4 h-4 mr-1" />
                  <span className="text-sm">Payment Successful</span>
                </div>
              )}
              {paymentStep === 'error' && (
                <div className="flex items-center text-red-600">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  <span className="text-sm">Payment Failed</span>
                </div>
              )}
            </div>
          </div>

          {/* Wallet Connection Status */}
          {!isConnected && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-yellow-600 mr-2" />
                <div>
                  <h3 className="text-sm font-medium text-yellow-800">
                    Wallet Required
                  </h3>
                  <p className="text-sm text-yellow-700 mt-1">
                    Connect your wallet to post a job. Platform fee: 0.001 ETH
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Payment Info */}
          {isConnected && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Zap className="w-5 h-5 text-blue-600 mr-2" />
                  <div>
                    <h3 className="text-sm font-medium text-blue-800">
                      Blockchain Payment
                    </h3>
                    <p className="text-sm text-blue-700">
                      Platform fee: 0.001 ETH • Balance: {balance ? `${parseFloat(balance).toFixed(4)} ETH` : 'Loading...'}
                    </p>
                  </div>
                </div>
                {gasEstimate && (
                  <div className="text-sm text-blue-600">
                    Est. Gas: {gasEstimate} ETH
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Title *
                </label>
                <input
                  type="text"
                  {...register('title', { 
                    required: 'Job title is required',
                    minLength: { value: 3, message: 'Title must be at least 3 characters' }
                  })}
                  className="form-input"
                  placeholder="e.g., Senior React Developer"
                />
                {errors.title && (
                  <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  {...register('location')}
                  className="form-input"
                  placeholder="e.g., New York, NY or Remote"
                />
              </div>
            </div>

            {/* Job Type and Experience */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Type *
                </label>
                <select {...register('jobType', { required: 'Job type is required' })} className="form-select">
                  {jobTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Experience Level *
                </label>
                <select {...register('experienceLevel', { required: 'Experience level is required' })} className="form-select">
                  {experienceLevels.map(level => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  {...register('isRemote')}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Remote Position
                </label>
              </div>
            </div>

            {/* Budget Range */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Minimum Budget (USD)
                </label>
                <input
                  type="number"
                  {...register('minBudget')}
                  className="form-input"
                  placeholder="e.g., 50000"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Budget (USD)
                </label>
                <input
                  type="number"
                  {...register('maxBudget')}
                  className="form-input"
                  placeholder="e.g., 80000"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Description *
              </label>
              <textarea
                {...register('description', { 
                  required: 'Job description is required',
                  minLength: { value: 50, message: 'Description must be at least 50 characters' }
                })}
                rows={6}
                className="form-textarea"
                placeholder="Describe the role, responsibilities, and what you're looking for..."
              />
              {errors.description && (
                <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
              )}
            </div>

            {/* Requirements */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Requirements
              </label>
              <textarea
                {...register('requirements')}
                rows={4}
                className="form-textarea"
                placeholder="List the skills, qualifications, and experience required..."
              />
            </div>

            {/* Skills Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Skills
              </label>
              
              {/* AI Extracted Skills */}
              {extractedSkills.length > 0 && (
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
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="ml-2 text-primary-600 hover:text-primary-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              {/* Manual Skill Input */}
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
                  Add
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isValid || !isConnected || isProcessing}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
              >
                {isProcessing ? (
                  <>
                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Post Job (0.001 ETH)
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default PostJob 