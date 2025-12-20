import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useState, useEffect } from "react";
import { getContractReadOnly, getContractWithSigner } from "./components/useContract";
import "./App.css";
import { useAccount } from 'wagmi';
import { useFhevm, useEncrypt, useDecrypt } from '../fhevm-sdk/src';

interface GrantData {
  id: string;
  name: string;
  encryptedAmount: string;
  publicBudget: number;
  spentPercentage: number;
  description: string;
  creator: string;
  timestamp: number;
  isVerified: boolean;
  decryptedValue?: number;
}

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [grants, setGrants] = useState<GrantData[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingGrant, setCreatingGrant] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ 
    visible: false, 
    status: "pending", 
    message: "" 
  });
  const [newGrantData, setNewGrantData] = useState({ name: "", amount: "", budget: "", description: "" });
  const [selectedGrant, setSelectedGrant] = useState<GrantData | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterVerified, setFilterVerified] = useState(false);
  const [stats, setStats] = useState({ total: 0, verified: 0, totalBudget: 0, totalSpent: 0 });
  const [contractAddress, setContractAddress] = useState("");
  const { initialize, isInitialized } = useFhevm();
  const { encrypt, isEncrypting } = useEncrypt();
  const { verifyDecryption, isDecrypting } = useDecrypt();

  useEffect(() => {
    const initFhevm = async () => {
      if (isConnected && !isInitialized) {
        try {
          await initialize();
        } catch (error) {
          console.error('FHEVM init error:', error);
        }
      }
    };
    initFhevm();
  }, [isConnected, isInitialized, initialize]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const contract = await getContractReadOnly();
        if (contract) {
          setContractAddress(await contract.getAddress());
          const businessIds = await contract.getAllBusinessIds();
          const grantsList: GrantData[] = [];
          for (const id of businessIds) {
            const data = await contract.getBusinessData(id);
            grantsList.push({
              id,
              name: data.name,
              encryptedAmount: id,
              publicBudget: Number(data.publicValue1) || 0,
              spentPercentage: Number(data.publicValue2) || 0,
              description: data.description,
              creator: data.creator,
              timestamp: Number(data.timestamp),
              isVerified: data.isVerified,
              decryptedValue: Number(data.decryptedValue) || 0
            });
          }
          setGrants(grantsList);
          calculateStats(grantsList);
        }
      } catch (error) {
        console.error('Load error:', error);
        setTransactionStatus({ 
          visible: true, 
          status: "error", 
          message: "Load failed" 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [isConnected]);

  const calculateStats = (list: GrantData[]) => {
    const total = list.length;
    const verified = list.filter(g => g.isVerified).length;
    const totalBudget = list.reduce((sum, g) => sum + g.publicBudget, 0);
    const totalSpent = list.reduce((sum, g) => sum + (g.decryptedValue || 0), 0);
    setStats({ total, verified, totalBudget, totalSpent });
  };

  const handleCheckAvailability = async () => {
    try {
      const contract = await getContractReadOnly();
      if (contract) {
        const available = await contract.isAvailable();
        if (available) {
          setTransactionStatus({ 
            visible: true, 
            status: "success", 
            message: "Contract is available" 
          });
          setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
        }
      }
    } catch (error) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Check failed" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    }
  };

  const createGrant = async () => {
    if (!isConnected || !address) return;
    setCreatingGrant(true);
    setTransactionStatus({ visible: true, status: "pending", message: "Creating with FHE..." });
    try {
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("No contract");
      const amountValue = parseInt(newGrantData.amount) || 0;
      const grantId = `grant-${Date.now()}`;
      const encryptedResult = await encrypt(contractAddress, address, amountValue);
      const tx = await contract.createBusinessData(
        grantId,
        newGrantData.name,
        encryptedResult.encryptedData,
        encryptedResult.proof,
        parseInt(newGrantData.budget) || 0,
        0,
        newGrantData.description
      );
      setTransactionStatus({ visible: true, status: "pending", message: "Waiting..." });
      await tx.wait();
      setTransactionStatus({ visible: true, status: "success", message: "Grant created!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      loadGrants();
      setShowCreateModal(false);
      setNewGrantData({ name: "", amount: "", budget: "", description: "" });
    } catch (e: any) {
      const errorMsg = e.message?.includes("rejected") ? "Rejected" : "Failed";
      setTransactionStatus({ visible: true, status: "error", message: errorMsg });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    } finally { 
      setCreatingGrant(false); 
    }
  };

  const loadGrants = async () => {
    setIsRefreshing(true);
    try {
      const contract = await getContractReadOnly();
      if (contract) {
        const businessIds = await contract.getAllBusinessIds();
        const grantsList: GrantData[] = [];
        for (const id of businessIds) {
          const data = await contract.getBusinessData(id);
          grantsList.push({
            id,
            name: data.name,
            encryptedAmount: id,
            publicBudget: Number(data.publicValue1) || 0,
            spentPercentage: Number(data.publicValue2) || 0,
            description: data.description,
            creator: data.creator,
            timestamp: Number(data.timestamp),
            isVerified: data.isVerified,
            decryptedValue: Number(data.decryptedValue) || 0
          });
        }
        setGrants(grantsList);
        calculateStats(grantsList);
      }
    } catch (error) {
      console.error('Refresh error:', error);
    } finally { 
      setIsRefreshing(false); 
    }
  };

  const handleDecrypt = async (grantId: string) => {
    if (!isConnected || !address) return;
    try {
      const contractRead = await getContractReadOnly();
      const contractWrite = await getContractWithSigner();
      if (!contractRead || !contractWrite) return;
      const data = await contractRead.getBusinessData(grantId);
      if (data.isVerified) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Already verified" 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
        return;
      }
      const encryptedValue = await contractRead.getEncryptedValue(grantId);
      const result = await verifyDecryption(
        [encryptedValue],
        contractAddress,
        (encoded, proof) => contractWrite.verifyDecryption(grantId, encoded, proof)
      );
      setTransactionStatus({ visible: true, status: "pending", message: "Verifying..." });
      const clearValue = result.decryptionResult.clearValues[encryptedValue];
      await loadGrants();
      setTransactionStatus({ visible: true, status: "success", message: "Decrypted!" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
      return Number(clearValue);
    } catch (e: any) {
      if (e.message?.includes("already verified")) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Already verified" 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
        await loadGrants();
        return;
      }
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Decrypt failed" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    }
  };

  const filteredGrants = grants.filter(g => {
    const matchesSearch = g.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         g.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterVerified || g.isVerified;
    return matchesSearch && matchesFilter;
  });

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner"></div>
      <p>Loading Silent Grant Tracker...</p>
    </div>
  );

  return (
    <div className="app">
      <header className="header">
        <div className="logo-section">
          <h1>Silent Grant Tracker</h1>
          <p>FHE-powered budget compliance</p>
        </div>
        <div className="header-controls">
          <button 
            onClick={handleCheckAvailability}
            className="availability-btn"
          >
            Check Contract
          </button>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="create-btn"
            disabled={!isConnected}
          >
            + New Grant
          </button>
          <div className="wallet-wrapper">
            <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
          </div>
        </div>
      </header>

      <div className="dashboard">
        <div className="stats-panel">
          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-content">
              <h3>Total Grants</h3>
              <div className="stat-value">{stats.total}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <h3>Verified</h3>
              <div className="stat-value">{stats.verified}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <h3>Total Budget</h3>
              <div className="stat-value">${stats.totalBudget.toLocaleString()}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🔍</div>
            <div className="stat-content">
              <h3>Spent</h3>
              <div className="stat-value">${stats.totalSpent.toLocaleString()}</div>
            </div>
          </div>
        </div>

        <div className="main-content">
          <div className="controls">
            <div className="search-bar">
              <input
                type="text"
                placeholder="Search grants..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <button className="search-btn">🔍</button>
            </div>
            <div className="filters">
              <label className="filter-toggle">
                <input
                  type="checkbox"
                  checked={filterVerified}
                  onChange={(e) => setFilterVerified(e.target.checked)}
                />
                <span>Verified Only</span>
              </label>
              <button onClick={loadGrants} className="refresh-btn" disabled={isRefreshing}>
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          <div className="grants-list">
            {filteredGrants.length === 0 ? (
              <div className="empty-state">
                <p>No grants found</p>
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="create-btn"
                  disabled={!isConnected}
                >
                  Create First Grant
                </button>
              </div>
            ) : (
              filteredGrants.map((grant) => (
                <div 
                  key={grant.id} 
                  className={`grant-card ${grant.isVerified ? 'verified' : ''} ${selectedGrant?.id === grant.id ? 'selected' : ''}`}
                  onClick={() => setSelectedGrant(grant)}
                >
                  <div className="grant-header">
                    <h3>{grant.name}</h3>
                    <span className={`status ${grant.isVerified ? 'verified' : 'pending'}`}>
                      {grant.isVerified ? '✅ Verified' : '🔒 Encrypted'}
                    </span>
                  </div>
                  <p className="grant-desc">{grant.description}</p>
                  <div className="grant-meta">
                    <span>Budget: ${grant.publicBudget.toLocaleString()}</span>
                    <span>Creator: {grant.creator.substring(0, 6)}...{grant.creator.substring(38)}</span>
                    <span>{new Date(grant.timestamp * 1000).toLocaleDateString()}</span>
                  </div>
                  <div className="grant-actions">
                    {grant.isVerified ? (
                      <div className="decrypted-value">
                        Spent: ${grant.decryptedValue?.toLocaleString()}
                      </div>
                    ) : (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDecrypt(grant.id);
                        }}
                        className="decrypt-btn"
                        disabled={!isConnected || isDecrypting}
                      >
                        🔓 Decrypt
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="chart-panel">
            <h3>Budget vs Spent Analysis</h3>
            <div className="chart-container">
              {grants.map(grant => (
                <div key={grant.id} className="chart-bar">
                  <div className="bar-label">{grant.name.substring(0, 10)}...</div>
                  <div className="bar-track">
                    <div 
                      className="bar-budget" 
                      style={{ width: `${Math.min(100, grant.publicBudget / 1000)}%` }}
                    >
                      <span className="bar-text">${grant.publicBudget.toLocaleString()}</span>
                    </div>
                    {grant.isVerified && grant.decryptedValue && (
                      <div 
                        className="bar-spent" 
                        style={{ width: `${Math.min(100, grant.decryptedValue / 1000)}%` }}
                      >
                        <span className="bar-text">${grant.decryptedValue.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="live-panel">
          <h3>Live Data Stream</h3>
          <div className="live-feed">
            {grants.slice(0, 5).map(grant => (
              <div key={grant.id} className="live-item">
                <div className="live-icon">🔐</div>
                <div className="live-content">
                  <strong>{grant.name}</strong>
                  <p>{grant.isVerified ? 'Verified' : 'Encrypted'} • ${grant.publicBudget.toLocaleString()}</p>
                </div>
                <div className="live-time">
                  {new Date(grant.timestamp * 1000).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Create New Grant</h2>
              <button onClick={() => setShowCreateModal(false)} className="close-btn">×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Grant Name</label>
                <input 
                  type="text" 
                  value={newGrantData.name}
                  onChange={(e) => setNewGrantData({...newGrantData, name: e.target.value})}
                  placeholder="Enter grant name"
                />
              </div>
              <div className="form-group">
                <label>Encrypted Amount (Integer)</label>
                <input 
                  type="number" 
                  value={newGrantData.amount}
                  onChange={(e) => setNewGrantData({...newGrantData, amount: e.target.value})}
                  placeholder="Enter amount"
                />
                <div className="hint">FHE Encrypted Integer</div>
              </div>
              <div className="form-group">
                <label>Public Budget</label>
                <input 
                  type="number" 
                  value={newGrantData.budget}
                  onChange={(e) => setNewGrantData({...newGrantData, budget: e.target.value})}
                  placeholder="Enter budget"
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <input 
                  type="text" 
                  value={newGrantData.description}
                  onChange={(e) => setNewGrantData({...newGrantData, description: e.target.value})}
                  placeholder="Enter description"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="cancel-btn">Cancel</button>
              <button 
                onClick={createGrant} 
                disabled={creatingGrant || isEncrypting || !newGrantData.name || !newGrantData.amount}
                className="submit-btn"
              >
                {creatingGrant || isEncrypting ? "Creating..." : "Create Grant"}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedGrant && (
        <div className="modal-overlay">
          <div className="modal detail-modal">
            <div className="modal-header">
              <h2>Grant Details</h2>
              <button onClick={() => setSelectedGrant(null)} className="close-btn">×</button>
            </div>
            <div className="modal-body">
              <div className="detail-section">
                <h3>{selectedGrant.name}</h3>
                <p>{selectedGrant.description}</p>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span>Budget</span>
                    <strong>${selectedGrant.publicBudget.toLocaleString()}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Status</span>
                    <strong className={selectedGrant.isVerified ? 'verified' : 'encrypted'}>
                      {selectedGrant.isVerified ? 'Verified' : 'Encrypted'}
                    </strong>
                  </div>
                  <div className="detail-item">
                    <span>Creator</span>
                    <strong>{selectedGrant.creator}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Created</span>
                    <strong>{new Date(selectedGrant.timestamp * 1000).toLocaleString()}</strong>
                  </div>
                </div>
                {selectedGrant.isVerified && selectedGrant.decryptedValue && (
                  <div className="decrypted-section">
                    <h4>Decrypted Amount</h4>
                    <div className="decrypted-value">${selectedGrant.decryptedValue.toLocaleString()}</div>
                    <div className="compliance">
                      Compliance: {((selectedGrant.decryptedValue / selectedGrant.publicBudget) * 100).toFixed(1)}%
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              {!selectedGrant.isVerified && (
                <button 
                  onClick={() => handleDecrypt(selectedGrant.id)}
                  disabled={!isConnected || isDecrypting}
                  className="decrypt-btn"
                >
                  {isDecrypting ? "Decrypting..." : "Decrypt Amount"}
                </button>
              )}
              <button onClick={() => setSelectedGrant(null)} className="close-btn">Close</button>
            </div>
          </div>
        </div>
      )}

      {transactionStatus.visible && (
        <div className={`toast ${transactionStatus.status}`}>
          <div className="toast-icon">
            {transactionStatus.status === "pending" && "⏳"}
            {transactionStatus.status === "success" && "✅"}
            {transactionStatus.status === "error" && "❌"}
          </div>
          <div className="toast-message">{transactionStatus.message}</div>
        </div>
      )}
    </div>
  );
};

export default App;