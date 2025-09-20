import { useState } from 'react'
import { useWeb3 } from '../contexts/Web3Context'
import { Wallet, ChevronDown, CheckCircle, AlertCircle } from 'lucide-react'

const WalletConnect = () => {
  const { 
    isConnected, 
    account, 
    balance, 
    chainId, 
    isConnecting,
    isMetaMaskInstalled,
    connectWallet, 
    disconnectWallet,
    getNetworkName 
  } = useWeb3()
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  const handleConnect = async () => {
    if (!isMetaMaskInstalled()) {
      window.open('https://metamask.io/download/', '_blank')
      return
    }
    
    await connectWallet()
  }

  const handleDisconnect = () => {
    disconnectWallet()
    setIsDropdownOpen(false)
  }

  const formatAddress = (address) => {
    if (!address) return ''
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  const getNetworkColor = (chainId) => {
    switch (chainId) {
      case 1: // Ethereum Mainnet
        return 'text-green-600'
      case 11155111: // Sepolia
        return 'text-blue-600'
      case 137: // Polygon
        return 'text-purple-600'
      case 80001: // Mumbai
        return 'text-pink-600'
      default:
        return 'text-gray-600'
    }
  }

  if (!isMetaMaskInstalled()) {
    return (
      <button
        onClick={handleConnect}
        className="wallet-btn"
      >
        <Wallet className="w-4 h-4" />
        <span className="hidden sm:inline">Install MetaMask</span>
      </button>
    )
  }

  if (!isConnected) {
    return (
      <button
        onClick={handleConnect}
        disabled={isConnecting}
        className="wallet-btn"
      >
        <Wallet className="w-4 h-4" />
        <span className="hidden sm:inline">
          {isConnecting ? 'Connecting...' : 'Connect Wallet'}
        </span>
      </button>
    )
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="wallet-btn wallet-btn-connected"
      >
        <CheckCircle className="w-4 h-4" />
        <span className="hidden sm:inline">{formatAddress(account)}</span>
        <ChevronDown className="w-4 h-4" />
      </button>

      {isDropdownOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
          {/* Account Info */}
          <div className="px-4 py-2 border-b border-gray-200">
            <div className="text-sm font-medium text-gray-900">
              Connected Account
            </div>
            <div className="text-xs text-gray-500 font-mono">
              {account}
            </div>
          </div>

          {/* Balance */}
          <div className="px-4 py-2 border-b border-gray-200">
            <div className="text-sm font-medium text-gray-900">
              Balance
            </div>
            <div className="text-sm text-gray-600">
              {balance ? `${parseFloat(balance).toFixed(4)} ETH` : 'Loading...'}
            </div>
          </div>

          {/* Network */}
          <div className="px-4 py-2 border-b border-gray-200">
            <div className="text-sm font-medium text-gray-900">
              Network
            </div>
            <div className={`text-sm ${getNetworkColor(chainId)}`}>
              {chainId ? getNetworkName(chainId) : 'Unknown'}
            </div>
          </div>

          {/* Actions */}
          <div className="px-2 py-1">
            <button
              onClick={handleDisconnect}
              className="w-full text-left px-2 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
            >
              Disconnect
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default WalletConnect 