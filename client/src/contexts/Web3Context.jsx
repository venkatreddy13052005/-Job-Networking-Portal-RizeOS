import { createContext, useContext, useState, useEffect } from 'react'
import { ethers } from 'ethers'
import { toast } from 'react-hot-toast'
import api from '../services/api'

const Web3Context = createContext()

export const useWeb3 = () => {
  const context = useContext(Web3Context)
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider')
  }
  return context
}

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState(null)
  const [provider, setProvider] = useState(null)
  const [signer, setSigner] = useState(null)
  const [chainId, setChainId] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [balance, setBalance] = useState(null)

  // Check if MetaMask is installed
  const isMetaMaskInstalled = () => {
    return typeof window !== 'undefined' && window.ethereum
  }

  // Get network name from chain ID
  const getNetworkName = (chainId) => {
    switch (chainId) {
      case 1:
        return 'Ethereum Mainnet'
      case 11155111:
        return 'Sepolia Testnet'
      case 137:
        return 'Polygon'
      case 80001:
        return 'Mumbai Testnet'
      default:
        return 'Unknown Network'
    }
  }

  // Connect wallet
  const connectWallet = async () => {
    if (!isMetaMaskInstalled()) {
      toast.error('MetaMask is not installed. Please install MetaMask to continue.')
      return { success: false, error: 'MetaMask not installed' }
    }

    setIsConnecting(true)

    try {
      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      })

      if (accounts.length === 0) {
        throw new Error('No accounts found')
      }

      const account = accounts[0]
      setAccount(account)

      // Create provider and signer
      const provider = new ethers.BrowserProvider(window.ethereum)
      const signer = await provider.getSigner()
      
      setProvider(provider)
      setSigner(signer)

      // Get chain ID
      const network = await provider.getNetwork()
      setChainId(network.chainId)

      // Get balance
      const balance = await provider.getBalance(account)
      setBalance(ethers.formatEther(balance))

      // Connect wallet to backend
      await connectWalletToBackend(account, signer)

      toast.success('Wallet connected successfully!')
      return { success: true, account }

    } catch (error) {
      console.error('Error connecting wallet:', error)
      const message = error.code === 4001 ? 'User rejected connection' : 'Failed to connect wallet'
      toast.error(message)
      return { success: false, error: message }
    } finally {
      setIsConnecting(false)
    }
  }

  // Connect wallet to backend
  const connectWalletToBackend = async (account, signer) => {
    try {
      const message = `Connect wallet to RIZE Job Portal\nUser ID: ${Date.now()}\nTimestamp: ${Date.now()}`
      const signature = await signer.signMessage(message)

      await api.post('/blockchain/connect', {
        walletAddress: account,
        signature,
        message
      })
    } catch (error) {
      console.error('Error connecting wallet to backend:', error)
      // Don't show error toast as this is optional
    }
  }

  // Disconnect wallet
  const disconnectWallet = () => {
    setAccount(null)
    setProvider(null)
    setSigner(null)
    setChainId(null)
    setBalance(null)
    toast.success('Wallet disconnected')
  }

  // Send payment
  const sendPayment = async (amount, toAddress) => {
    if (!signer || !account) {
      toast.error('Please connect your wallet first')
      return { success: false, error: 'Wallet not connected' }
    }

    try {
      const amountWei = ethers.parseEther(amount.toString())
      
      // Create transaction
      const tx = {
        to: toAddress,
        value: amountWei
      }

      // Send transaction
      const transaction = await signer.sendTransaction(tx)
      
      // Wait for confirmation
      const receipt = await transaction.wait()

      // Verify payment with backend
      const verification = await api.post('/blockchain/pay', {
        amount: amount,
        transactionHash: receipt.hash,
        gasUsed: receipt.gasUsed.toString(),
        gasPrice: transaction.gasPrice.toString()
      })

      if (verification.data.success) {
        toast.success('Payment sent successfully!')
        return { 
          success: true, 
          transactionHash: receipt.hash,
          receipt 
        }
      } else {
        throw new Error('Payment verification failed')
      }

    } catch (error) {
      console.error('Error sending payment:', error)
      const message = error.message || 'Failed to send payment'
      toast.error(message)
      return { success: false, error: message }
    }
  }

  // Get gas estimate
  const getGasEstimate = async (amount, toAddress) => {
    if (!provider) {
      return null
    }

    try {
      const amountWei = ethers.parseEther(amount.toString())
      
      const tx = {
        to: toAddress,
        value: amountWei
      }

      const gasEstimate = await provider.estimateGas(tx)
      const feeData = await provider.getFeeData()

      return {
        gasEstimate: gasEstimate.toString(),
        gasPrice: feeData.gasPrice.toString(),
        maxFeePerGas: feeData.maxFeePerGas?.toString(),
        maxPriorityFeePerGas: feeData.maxPriorityFeePerGas?.toString(),
        estimatedTotal: (parseFloat(amount) + parseFloat(ethers.formatEther(gasEstimate * feeData.gasPrice))).toFixed(6)
      }
    } catch (error) {
      console.error('Error estimating gas:', error)
      return null
    }
  }

  // Switch network
  const switchNetwork = async (targetChainId) => {
    if (!window.ethereum) {
      toast.error('MetaMask is not installed')
      return { success: false }
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }]
      })

      // Update chain ID
      const network = await provider.getNetwork()
      setChainId(network.chainId)

      toast.success(`Switched to ${getNetworkName(network.chainId)}`)
      return { success: true }
    } catch (error) {
      console.error('Error switching network:', error)
      toast.error('Failed to switch network')
      return { success: false, error: error.message }
    }
  }

  // Listen for account changes
  useEffect(() => {
    if (typeof window !== 'undefined' && window.ethereum) {
      const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
          // User disconnected wallet
          disconnectWallet()
        } else {
          // User switched accounts
          setAccount(accounts[0])
        }
      }

      const handleChainChanged = (chainId) => {
        setChainId(parseInt(chainId, 16))
        window.location.reload()
      }

      window.ethereum.on('accountsChanged', handleAccountsChanged)
      window.ethereum.on('chainChanged', handleChainChanged)

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged)
        window.ethereum.removeListener('chainChanged', handleChainChanged)
      }
    }
  }, [])

  // Auto-connect if previously connected
  useEffect(() => {
    const autoConnect = async () => {
      if (isMetaMaskInstalled() && window.ethereum.selectedAddress) {
        await connectWallet()
      }
    }

    autoConnect()
  }, [])

  const value = {
    account,
    provider,
    signer,
    chainId,
    balance,
    isConnecting,
    isConnected: !!account,
    isMetaMaskInstalled,
    getNetworkName,
    connectWallet,
    disconnectWallet,
    sendPayment,
    getGasEstimate,
    switchNetwork
  }

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  )
} 