{\rtf1\ansi\ansicpg1252\cocoartf2822
\cocoatextscaling0\cocoaplatform0{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
{\*\expandedcolortbl;;}
\margl1440\margr1440\vieww11520\viewh8400\viewkind0
\pard\tx720\tx1440\tx2160\tx2880\tx3600\tx4320\tx5040\tx5760\tx6480\tx7200\tx7920\tx8640\pardirnatural\partightenfactor0

\f0\fs24 \cf0 import React, \{ useState, useEffect \} from 'react';\
import \{ RotateCcw, X, Plus, Edit, Trash2, ChevronRight, User, Target, RefreshCw, Link, AlertCircle \} from 'lucide-react';\
\
export default function ESADealTracker() \{\
  const [esaMembers, setEsaMembers] = useState([\
    \{ name: 'Sarah Johnson', deals: 0 \},\
    \{ name: 'Mike Chen', deals: 0 \},\
    \{ name: 'Lisa Rodriguez', deals: 0 \},\
    \{ name: 'David Kim', deals: 0 \},\
    \{ name: 'Emma Wilson', deals: 0 \},\
    \{ name: 'Alex Thompson', deals: 0 \}\
  ]);\
  \
  const [newMemberName, setNewMemberName] = useState('');\
  const [showSettings, setShowSettings] = useState(false);\
  const [isAssigning, setIsAssigning] = useState(false);\
  const [showResetConfirm, setShowResetConfirm] = useState(false);\
  \
  // Google Sheets integration state\
  const [sheetsConfig, setSheetsConfig] = useState(\{\
    sheetId: '',\
    serviceAccountEmail: '',\
    privateKey: '',\
    connected: false\
  \});\
  const [showSheetsSetup, setShowSheetsSetup] = useState(false);\
  const [isSyncing, setIsSyncing] = useState(false);\
  const [lastSync, setLastSync] = useState(null);\
  const [syncError, setSyncError] = useState('');\
\
  // Load saved sheets config from localStorage on mount\
  useEffect(() => \{\
    if (typeof window !== 'undefined') \{\
      const savedConfig = JSON.parse(localStorage.getItem('sheetsConfig') || '\{\}');\
      if (savedConfig.sheetId && savedConfig.serviceAccountEmail && savedConfig.privateKey) \{\
        setSheetsConfig(\{ ...savedConfig, connected: true \});\
        syncFromSheets(savedConfig);\
      \}\
    \}\
  \}, []);\
\
  const syncFromSheets = async (config = sheetsConfig) => \{\
    if (!config.connected || !config.sheetId) return;\
    \
    setIsSyncing(true);\
    setSyncError('');\
    \
    try \{\
      const accessToken = await getAccessToken(config);\
      \
      const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/$\{config.sheetId\}/values/Sheet1!A:B`, \{\
        headers: \{\
          'Authorization': `Bearer $\{accessToken\}`,\
        \}\
      \});\
      \
      if (!response.ok) throw new Error('Failed to fetch data from Google Sheets');\
      \
      const data = await response.json();\
      const rows = data.values?.slice(1) || []; // Skip header row\
      \
      const updatedESAs = rows.map(([name, deals]) => (\{\
        name: name || '',\
        deals: parseInt(deals) || 0\
      \})).filter(esa => esa.name);\
      \
      if (updatedESAs.length > 0) \{\
        setEsaMembers(updatedESAs);\
      \}\
      \
      setLastSync(new Date());\
    \} catch (error) \{\
      setSyncError(error.message);\
      console.error('Sync error:', error);\
    \} finally \{\
      setIsSyncing(false);\
    \}\
  \};\
\
  const syncToSheets = async (updatedMembers = esaMembers) => \{\
    if (!sheetsConfig.connected || !sheetsConfig.sheetId) return;\
    \
    try \{\
      const accessToken = await getAccessToken(sheetsConfig);\
      \
      const values = [\
        ['Name', 'Deals'], // Header row\
        ...updatedMembers.map(esa => [esa.name, esa.deals])\
      ];\
      \
      const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/$\{sheetsConfig.sheetId\}/values/Sheet1!A:B?valueInputOption=RAW`, \{\
        method: 'PUT',\
        headers: \{\
          'Authorization': `Bearer $\{accessToken\}`,\
          'Content-Type': 'application/json'\
        \},\
        body: JSON.stringify(\{ values \})\
      \});\
      \
      if (!response.ok) throw new Error('Failed to update Google Sheets');\
      \
      setLastSync(new Date());\
      setSyncError('');\
    \} catch (error) \{\
      setSyncError(error.message);\
      console.error('Sync to sheets error:', error);\
    \}\
  \};\
\
  const getAccessToken = async (config) => \{\
    try \{\
      // Import jsonwebtoken dynamically for client-side use\
      const jwt = (await import('jsonwebtoken')).default;\
      \
      const now = Math.floor(Date.now() / 1000);\
      const payload = \{\
        iss: config.serviceAccountEmail,\
        scope: 'https://www.googleapis.com/auth/spreadsheets',\
        aud: 'https://oauth2.googleapis.com/token',\
        exp: now + 3600,\
        iat: now,\
      \};\
\
      const token = jwt.sign(payload, config.privateKey, \{ algorithm: 'RS256' \});\
      \
      const response = await fetch('https://oauth2.googleapis.com/token', \{\
        method: 'POST',\
        headers: \{\
          'Content-Type': 'application/x-www-form-urlencoded',\
        \},\
        body: new URLSearchParams(\{\
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',\
          assertion: token,\
        \}),\
      \});\
\
      const data = await response.json();\
      if (!response.ok) throw new Error(data.error_description || 'Failed to get access token');\
      \
      return data.access_token;\
    \} catch (error) \{\
      console.error('Auth error:', error);\
      throw new Error('Authentication failed. Check your credentials.');\
    \}\
  \};\
\
  const connectToSheets = () => \{\
    if (!sheetsConfig.sheetId || !sheetsConfig.serviceAccountEmail || !sheetsConfig.privateKey) \{\
      setSyncError('Please fill in all required fields');\
      return;\
    \}\
    \
    const config = \{ ...sheetsConfig, connected: true \};\
    setSheetsConfig(config);\
    \
    if (typeof window !== 'undefined') \{\
      localStorage.setItem('sheetsConfig', JSON.stringify(config));\
    \}\
    \
    setShowSheetsSetup(false);\
    syncFromSheets(config);\
  \};\
\
  const disconnectSheets = () => \{\
    setSheetsConfig(\{\
      sheetId: '',\
      serviceAccountEmail: '',\
      privateKey: '',\
      connected: false\
    \});\
    \
    if (typeof window !== 'undefined') \{\
      localStorage.removeItem('sheetsConfig');\
    \}\
    \
    setLastSync(null);\
    setSyncError('');\
  \};\
\
  // Get next ESA in rotation (the one with least deals)\
  const getNextESA = () => \{\
    if (esaMembers.length === 0) return null;\
    \
    const minDeals = Math.min(...esaMembers.map(esa => esa.deals));\
    const availableESAs = esaMembers.filter(esa => esa.deals === minDeals);\
    \
    return availableESAs[0];\
  \};\
\
  const nextESA = getNextESA();\
  const totalDeals = esaMembers.reduce((sum, esa) => sum + esa.deals, 0);\
\
  const addESA = async () => \{\
    if (newMemberName.trim() && !esaMembers.some(esa => esa.name === newMemberName.trim())) \{\
      const updatedMembers = [...esaMembers, \{ name: newMemberName.trim(), deals: 0 \}];\
      setEsaMembers(updatedMembers);\
      setNewMemberName('');\
      \
      if (sheetsConfig.connected) \{\
        await syncToSheets(updatedMembers);\
      \}\
    \}\
  \};\
\
  const removeESA = async (nameToRemove) => \{\
    const updatedMembers = esaMembers.filter(esa => esa.name !== nameToRemove);\
    setEsaMembers(updatedMembers);\
    \
    if (sheetsConfig.connected) \{\
      await syncToSheets(updatedMembers);\
    \}\
  \};\
\
  const assignDeal = async () => \{\
    if (!nextESA) return;\
    \
    setIsAssigning(true);\
    \
    setTimeout(async () => \{\
      const updatedMembers = esaMembers.map(esa => \
        esa.name === nextESA.name \
          ? \{ ...esa, deals: esa.deals + 1 \}\
          : esa\
      );\
      \
      setEsaMembers(updatedMembers);\
      setIsAssigning(false);\
      \
      if (sheetsConfig.connected) \{\
        await syncToSheets(updatedMembers);\
      \}\
    \}, 800);\
  \};\
\
  const resetAllCounts = async () => \{\
    const updatedMembers = esaMembers.map(esa => (\{ ...esa, deals: 0 \}));\
    setEsaMembers(updatedMembers);\
    setShowResetConfirm(false);\
    \
    if (sheetsConfig.connected) \{\
      await syncToSheets(updatedMembers);\
    \}\
  \};\
\
  const resetToDefault = () => \{\
    setEsaMembers([\
      \{ name: 'Sarah Johnson', deals: 0 \},\
      \{ name: 'Mike Chen', deals: 0 \},\
      \{ name: 'Lisa Rodriguez', deals: 0 \},\
      \{ name: 'David Kim', deals: 0 \},\
      \{ name: 'Emma Wilson', deals: 0 \},\
      \{ name: 'Alex Thompson', deals: 0 \}\
    ]);\
  \};\
\
  const clearAll = () => \{\
    setEsaMembers([]);\
  \};\
\
  const handleKeyPress = (e) => \{\
    if (e.key === 'Enter') \{\
      addESA();\
    \}\
  \};\
\
  return (\
    <div className="min-h-screen bg-gray-50 p-8">\
      <div className="max-w-md mx-auto">\
        \{/* Header */\}\
        <div className="text-center mb-8">\
          <h1 className="text-3xl font-semibold text-gray-900 mb-2">ESA Deal Tracker</h1>\
          <p className="text-gray-600">Fair deal distribution synced with Google Sheets</p>\
        </div>\
\
        \{/* Google Sheets Status */\}\
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 mb-6">\
          <div className="flex items-center justify-between">\
            <div className="flex items-center gap-3">\
              <Link className="w-5 h-5 text-gray-500" />\
              <div>\
                <p className="text-sm font-medium text-gray-900">Google Sheets Connection</p>\
                <p className=\{`text-xs $\{sheetsConfig.connected ? 'text-green-600' : 'text-gray-500'\}`\}>\
                  \{sheetsConfig.connected ? 'Connected' : 'Disconnected'\}\
                  \{lastSync && sheetsConfig.connected && (\
                    <span className="ml-2">\'95 Last sync: \{lastSync.toLocaleTimeString()\}</span>\
                  )\}\
                </p>\
              </div>\
            </div>\
            <div className="flex items-center gap-2">\
              \{sheetsConfig.connected ? (\
                <>\
                  <button\
                    onClick=\{() => syncFromSheets()\}\
                    disabled=\{isSyncing\}\
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"\
                    title="Sync Now"\
                  >\
                    <RefreshCw className=\{`w-4 h-4 $\{isSyncing ? 'animate-spin' : ''\}`\} />\
                  </button>\
                  <button\
                    onClick=\{() => setShowSheetsSetup(true)\}\
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"\
                  >\
                    <Edit className="w-4 h-4" />\
                  </button>\
                </>\
              ) : (\
                <button\
                  onClick=\{() => setShowSheetsSetup(true)\}\
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"\
                >\
                  Connect to Google Sheets\
                </button>\
              )\}\
            </div>\
          </div>\
          \{syncError && (\
            <div className="mt-2 flex items-center gap-2 text-red-600 text-xs">\
              <AlertCircle className="w-3 h-3" />\
              \{syncError\}\
            </div>\
          )\}\
        </div>\
\
        \{/* Main Assignment Card */\}\
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 mb-6">\
          <div className="p-8">\
            \{nextESA ? (\
              <div className="text-center">\
                <p className="text-sm text-gray-500 mb-6 tracking-wide flex items-center justify-center gap-2">\
                  <Target className="w-4 h-4" />\
                  Next ESA\
                </p>\
                <div className=\{`transition-all duration-300 $\{isAssigning ? 'scale-105 opacity-70' : 'scale-100 opacity-100'\}`\}>\
                  <div className="flex items-center justify-center mb-4">\
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">\
                      <User className="w-8 h-8 text-blue-600" />\
                    </div>\
                  </div>\
                  <h2 className="text-3xl font-semibold text-gray-900 mb-2">\
                    \{nextESA.name\}\
                  </h2>\
                  <p className="text-sm text-gray-500 mb-8">\
                    \{nextESA.deals\} deals assigned\
                  </p>\
                </div>\
                \
                <button\
                  onClick=\{assignDeal\}\
                  disabled=\{isAssigning\}\
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium py-4 px-6 rounded-2xl text-base transition-all duration-200 flex items-center justify-center gap-3 shadow-sm"\
                >\
                  \{isAssigning ? (\
                    <>\
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />\
                      Deal Assigned!\
                    </>\
                  ) : (\
                    <>\
                      Assign Deal\
                      <ChevronRight className="w-4 h-4" />\
                    </>\
                  )\}\
                </button>\
              </div>\
            ) : (\
              <div className="text-center py-8">\
                <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />\
                <p className="text-gray-500">No ESAs available. Please add team members.</p>\
                <button\
                  onClick=\{() => setShowSettings(true)\}\
                  className="mt-4 text-blue-600 hover:text-blue-700 font-medium"\
                >\
                  Add ESA\
                </button>\
              </div>\
            )\}\
          </div>\
        </div>\
\
        \{/* Stats Card */\}\
        \{totalDeals > 0 && (\
          <div className="bg-white rounded-3xl shadow-sm border border-gray-200 mb-6 p-6">\
            <div className="flex items-center justify-between">\
              <div>\
                <p className="text-sm text-gray-500">Total Deals Assigned This Month</p>\
                <p className="text-2xl font-semibold text-gray-900">\{totalDeals\}</p>\
              </div>\
              <div className="flex gap-2">\
                <button\
                  onClick=\{() => setShowResetConfirm(true)\}\
                  className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors flex items-center gap-2"\
                >\
                  <RotateCcw className="w-4 h-4" />\
                  <span className="text-sm font-medium">Reset</span>\
                </button>\
              </div>\
            </div>\
          </div>\
        )\}\
\
        \{/* ESA List */\}\
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 mb-6">\
          <div className="p-6">\
            <div className="flex items-center justify-between mb-4">\
              <h3 className="text-lg font-medium text-gray-900">ESA Team</h3>\
              <div className="flex items-center gap-2">\
                <span className="text-sm text-gray-500">\{esaMembers.length\}</span>\
                <button\
                  onClick=\{() => setShowSettings(!showSettings)\}\
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"\
                >\
                  <Edit className="w-4 h-4 text-gray-500" />\
                </button>\
              </div>\
            </div>\
            \
            \{/* Settings Panel */\}\
            \{showSettings && (\
              <div className="mb-6 p-4 bg-gray-50 rounded-2xl border border-gray-100">\
                <div className="flex items-center justify-between mb-4">\
                  <h4 className="text-sm font-medium text-gray-700">ESA Management</h4>\
                  <button\
                    onClick=\{() => setShowSettings(false)\}\
                    className="p-1 hover:bg-gray-200 rounded-lg transition-colors"\
                  >\
                    <X className="w-4 h-4 text-gray-500" />\
                  </button>\
                </div>\
                <div className="space-y-4">\
                  <div>\
                    <label className="block text-sm font-medium text-gray-700 mb-2">\
                      Add ESA\
                    </label>\
                    <div className="flex gap-2">\
                      <input\
                        type="text"\
                        value=\{newMemberName\}\
                        onChange=\{(e) => setNewMemberName(e.target.value)\}\
                        onKeyPress=\{handleKeyPress\}\
                        placeholder="Enter ESA name"\
                        className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm"\
                        maxLength=\{30\}\
                      />\
                      <button\
                        onClick=\{addESA\}\
                        disabled=\{!newMemberName.trim()\}\
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-xl font-medium transition-all flex items-center gap-2 text-sm"\
                      >\
                        <Plus className="w-4 h-4" />\
                        Add\
                      </button>\
                    </div>\
                  </div>\
\
                  <div className="flex gap-2 pt-2 border-t border-gray-200">\
                    <button\
                      onClick=\{resetToDefault\}\
                      className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors text-sm"\
                    >\
                      Reset to Default\
                    </button>\
                    \
                    <button\
                      onClick=\{clearAll\}\
                      className="flex-1 px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"\
                    >\
                      <Trash2 className="w-4 h-4" />\
                      Clear All\
                    </button>\
                  </div>\
                </div>\
              </div>\
            )\}\
            \
            \{/* ESA List */\}\
            <div className="space-y-2">\
              \{esaMembers\
                .sort((a, b) => a.deals - b.deals)\
                .map((esa, index) => (\
                <div\
                  key=\{esa.name\}\
                  className=\{`flex items-center justify-between p-4 rounded-xl transition-all $\{\
                    esa.name === nextESA?.name\
                      ? 'bg-blue-50 text-blue-900 ring-1 ring-blue-200'\
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'\
                  \}`\}\
                >\
                  <div className="flex items-center gap-3">\
                    <div className=\{`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium $\{\
                      esa.name === nextESA?.name\
                        ? 'bg-blue-200 text-blue-800'\
                        : 'bg-white text-gray-700 border border-gray-200'\
                    \}`\}>\
                      \{index + 1\}\
                    </div>\
                    <div>\
                      <p className="font-medium">\{esa.name\}</p>\
                      <p className="text-xs text-gray-500">\
                        \{esa.deals\} deals assigned\
                      </p>\
                    </div>\
                  </div>\
                  \
                  <div className="flex items-center gap-3">\
                    <div className=\{`px-3 py-1 rounded-full text-sm font-medium $\{\
                      esa.name === nextESA?.name\
                        ? 'bg-blue-100 text-blue-800'\
                        : 'bg-gray-200 text-gray-700'\
                    \}`\}>\
                      \{esa.deals\}\
                    </div>\
                    \
                    \{esa.name === nextESA?.name && (\
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />\
                    )\}\
                    \
                    \{showSettings && (\
                      <button\
                        onClick=\{() => removeESA(esa.name)\}\
                        className="p-1 hover:bg-red-100 rounded-md transition-colors"\
                      >\
                        <X className="w-4 h-4 text-red-500" />\
                      </button>\
                    )\}\
                  </div>\
                </div>\
              ))\}\
            </div>\
          </div>\
        </div>\
\
        \{/* Google Sheets Setup Modal */\}\
        \{showSheetsSetup && (\
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">\
            <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto">\
              <div className="flex items-center justify-between mb-4">\
                <h3 className="text-lg font-semibold text-gray-900">Google Sheets Connection</h3>\
                <button\
                  onClick=\{() => setShowSheetsSetup(false)\}\
                  className="p-1 hover:bg-gray-100 rounded-lg transition-colors"\
                >\
                  <X className="w-5 h-5 text-gray-500" />\
                </button>\
              </div>\
\
              <div className="mb-6 p-4 bg-blue-50 rounded-xl">\
                <h4 className="text-sm font-medium text-blue-900 mb-2">Setup Instructions</h4>\
                <ol className="text-xs text-blue-800 space-y-1">\
                  <li>1. Create a Google Sheet with columns: Name, Deals</li>\
                  <li>2. Share the sheet with your service account email</li>\
                  <li>3. Copy the sheet ID from the URL</li>\
                  <li>4. Enter your credentials below</li>\
                </ol>\
              </div>\
\
              <div className="space-y-4">\
                <div>\
                  <label className="block text-sm font-medium text-gray-700 mb-2">\
                    Sheet ID\
                  </label>\
                  <input\
                    type="text"\
                    value=\{sheetsConfig.sheetId\}\
                    onChange=\{(e) => setSheetsConfig(prev => (\{ ...prev, sheetId: e.target.value \}))\}\
                    placeholder="Enter Google Sheet ID"\
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm"\
                  />\
                </div>\
\
                <div>\
                  <label className="block text-sm font-medium text-gray-700 mb-2">\
                    Service Account Email\
                  </label>\
                  <input\
                    type="email"\
                    value=\{sheetsConfig.serviceAccountEmail\}\
                    onChange=\{(e) => setSheetsConfig(prev => (\{ ...prev, serviceAccountEmail: e.target.value \}))\}\
                    placeholder="your-service-account@project.iam.gserviceaccount.com"\
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm"\
                  />\
                </div>\
\
                <div>\
                  <label className="block text-sm font-medium text-gray-700 mb-2">\
                    Private Key\
                  </label>\
                  <textarea\
                    value=\{sheetsConfig.privateKey\}\
                    onChange=\{(e) => setSheetsConfig(prev => (\{ ...prev, privateKey: e.target.value \}))\}\
                    placeholder="-----BEGIN PRIVATE KEY-----..."\
                    rows=\{3\}\
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm font-mono"\
                  />\
                </div>\
              </div>\
\
              <div className="flex gap-3 mt-6">\
                \{sheetsConfig.connected ? (\
                  <button\
                    onClick=\{disconnectSheets\}\
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors"\
                  >\
                    Disconnect\
                  </button>\
                ) : (\
                  <button\
                    onClick=\{connectToSheets\}\
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors"\
                  >\
                    Connect\
                  </button>\
                )\}\
                <button\
                  onClick=\{() => setShowSheetsSetup(false)\}\
                  className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"\
                >\
                  Cancel\
                </button>\
              </div>\
            </div>\
          </div>\
        )\}\
\
        \{/* Reset Confirmation Modal */\}\
        \{showResetConfirm && (\
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">\
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full">\
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Reset Deal Counts</h3>\
              <p className="text-gray-600 mb-6">Are you sure you want to reset all deal counts to 0?</p>\
              <div className="flex gap-3">\
                <button\
                  onClick=\{() => setShowResetConfirm(false)\}\
                  className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"\
                >\
                  Cancel\
                </button>\
                <button\
                  onClick=\{resetAllCounts\}\
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors"\
                >\
                  Reset\
                </button>\
              </div>\
            </div>\
          </div>\
        )\}\
      </div>\
    </div>\
  );\
\}}