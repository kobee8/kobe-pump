import React, { useState } from "react";
import { PROJECT_CONFIG, resolveOwnerFee } from "./config/launchpadConfig";

declare global {
  interface Window {
    ethereum?: any;
  }
}

interface TxPreview {
  action: "CREATE_TOKEN" | "BUY" | "SELL";
  tokenSymbol: string;
  inputAmount: string;
  expectedOutput: string;
  ownerFeePercent: number;
  ownerFeeAmount: string;
  estimatedGasEth: string;
  summary: string;
}

export default function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"create" | "trade" | "graduation">("create");

  const approvedPresets = [1, 1.5, 2];
  const feeCheck = resolveOwnerFee(PROJECT_CONFIG.preferredOwnerFeePercent, approvedPresets);
  const [ownerFeePercent, setOwnerFeePercent] = useState<number>(feeCheck.effectiveFeePercent);

  const [tokenName, setTokenName] = useState("");
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [tokenDesc, setTokenDesc] = useState("");
  const [initialBuyEth, setInitialBuyEth] = useState("0.01");

  const [tradeSide, setTradeSide] = useState<"BUY" | "SELL">("BUY");
  const [tradeTokenAddr, setTradeTokenAddr] = useState("");
  const [tradeAmount, setTradeAmount] = useState("0.05");

  const [pendingTx, setPendingTx] = useState<TxPreview | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function connectWallet() {
    if (!window.ethereum) {
      alert("Lütfen MetaMask veya EVM uyumlu bir cüzdan kurun.");
      return;
    }
    const accounts: string[] = await window.ethereum.request({ method: "eth_requestAccounts" });
    const hexChain: string = await window.ethereum.request({ method: "eth_chainId" });
    setAccount(accounts[0]);
    setChainId(parseInt(hexChain, 16));
  }

  async function switchToGiwa() {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: PROJECT_CONFIG.chainIdHex }],
      });
      setChainId(PROJECT_CONFIG.chainId);
    } catch {
      alert("GIWA Sepolia (Chain ID: 91342) ağını cüzdanınıza ekleyin veya .env içine VITE_GIWA_RPC_URL tanımlayın.");
    }
  }

  function handlePreviewCreate(e: React.FormEvent) {
    e.preventDefault();
    const buyVal = Math.max(0, Number(initialBuyEth) || 0);
    const feeVal = (buyVal * ownerFeePercent) / 100;
    const sym = (tokenSymbol || "KOBE").toUpperCase();
    setPendingTx({
      action: "CREATE_TOKEN",
      tokenSymbol: sym,
      inputAmount: `${buyVal} ETH`,
      expectedOutput: `Deploy ${tokenName || "Kobe Token"} (${sym})`,
      ownerFeePercent,
      ownerFeeAmount: `${feeVal.toFixed(6)} ETH`,
      estimatedGasEth: "~0.0004 ETH",
      summary: `Deploy ${tokenName || "Kobe Token"} on GIWA Sepolia (91342) with ${ownerFeePercent}% owner fee.`,
    });
  }

  function handlePreviewTrade(e: React.FormEvent) {
    e.preventDefault();
    const amt = Math.max(0, Number(tradeAmount) || 0);
    const feeVal = (amt * ownerFeePercent) / 100;
    const net = amt - feeVal;
    const sym = (tokenSymbol || "KOBE").toUpperCase();
    setPendingTx({
      action: tradeSide,
      tokenSymbol: sym,
      inputAmount: tradeSide === "BUY" ? `${amt} ETH` : `${amt} ${sym}`,
      expectedOutput:
        tradeSide === "BUY"
          ? `~${(net * 1_000_000).toLocaleString()} ${sym}`
          : `~${(net * 0.000001).toFixed(6)} ETH`,
      ownerFeePercent,
      ownerFeeAmount: tradeSide === "BUY" ? `${feeVal.toFixed(6)} ETH` : `${feeVal.toFixed(4)} ${sym}`,
      estimatedGasEth: "~0.00025 ETH",
      summary: `${tradeSide} quote for ${sym} on GIWA Sepolia bonding curve.`,
    });
  }

  return (
    <div style={{ minHeight: "100vh", background: "#090d16", color: "#f1f5f9", fontFamily: "system-ui, sans-serif", padding: 24 }}>
      <header style={{ maxWidth: 960, margin: "0 auto 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, letterSpacing: 1 }}>{PROJECT_CONFIG.name}</h1>
          <small style={{ color: "#94a3b8" }}>
            GIWA Sepolia (Chain ID {PROJECT_CONFIG.chainId}) · @ammora-protocol/sdk@{PROJECT_CONFIG.sdkVersion}
          </small>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {account && chainId !== PROJECT_CONFIG.chainId && (
            <button onClick={switchToGiwa} style={{ background: "#f59e0b", color: "#000", border: "none", padding: "9px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>
              Switch to GIWA Sepolia
            </button>
          )}
          <button onClick={connectWallet} style={{ background: "#10b981", color: "#052e16", border: "none", padding: "10px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>
            {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : "Connect Wallet"}
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: "0 auto" }}>
        <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: 16, marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <strong>Owner Fee Preset</strong>
          <div style={{ display: "flex", gap: 8 }}>
            {approvedPresets.map((p) => (
              <button
                key={p}
                onClick={() => setOwnerFeePercent(p)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  border: ownerFeePercent === p ? "1px solid #10b981" : "1px solid #374151",
                  background: ownerFeePercent === p ? "#064e3b" : "#1f2937",
                  color: "#f9fafb",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                {p}%
              </button>
            ))}
          </div>
        </section>

        <nav style={{ display: "flex", gap: 10, marginBottom: 20 }}>
          {(["create", "trade", "graduation"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                background: activeTab === tab ? "#2563eb" : "#1f2937",
                color: "#fff",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              {tab === "create" ? "Create Token" : tab === "trade" ? "Bonding Curve Trade" : "Graduation View"}
            </button>
          ))}
        </nav>

        {activeTab === "create" && (
          <form onSubmit={handlePreviewCreate} style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: 20, display: "grid", gap: 14 }}>
            <h2 style={{ margin: 0 }}>Launch a Token</h2>
            <input placeholder="Token Name (e.g. Kobe Coin)" value={tokenName} onChange={(e) => setTokenName(e.target.value)} style={inputStyle} />
            <input placeholder="Symbol (e.g. KOBE)" value={tokenSymbol} onChange={(e) => setTokenSymbol(e.target.value)} style={inputStyle} />
            <textarea placeholder="Description" value={tokenDesc} onChange={(e) => setTokenDesc(e.target.value)} rows={3} style={inputStyle} />
            <input placeholder="Initial Buy (ETH)" value={initialBuyEth} onChange={(e) => setInitialBuyEth(e.target.value)} style={inputStyle} />
            <button type="submit" style={btnStyle}>Preview Token Launch</button>
          </form>
        )}

        {activeTab === "trade" && (
          <form onSubmit={handlePreviewTrade} style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: 20, display: "grid", gap: 14 }}>
            <h2 style={{ margin: 0 }}>Bonding-Curve Market</h2>
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" onClick={() => setTradeSide("BUY")} style={{ ...btnStyle, flex: 1, background: tradeSide === "BUY" ? "#10b981" : "#1f2937", color: tradeSide === "BUY" ? "#052e16" : "#fff" }}>BUY</button>
              <button type="button" onClick={() => setTradeSide("SELL")} style={{ ...btnStyle, flex: 1, background: tradeSide === "SELL" ? "#ef4444" : "#1f2937", color: "#fff" }}>SELL</button>
            </div>
            <input placeholder="Token Address (0x...)" value={tradeTokenAddr} onChange={(e) => setTradeTokenAddr(e.target.value)} style={inputStyle} />
            <input placeholder={tradeSide === "BUY" ? "Amount in ETH" : "Token Amount"} value={tradeAmount} onChange={(e) => setTradeAmount(e.target.value)} style={inputStyle} />
            <button type="submit" style={btnStyle}>Quote & Preview {tradeSide}</button>
          </form>
        )}

        {activeTab === "graduation" && (
          <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: 20 }}>
            <h2 style={{ marginTop: 0 }}>Graduation Progress</h2>
            <p style={{ color: "#94a3b8" }}>{tokenName || "Kobe Token"} ({tokenSymbol || "KOBE"}) — 2.4 / 4.0 ETH raised</p>
            <div style={{ width: "100%", height: 14, background: "#1f2937", borderRadius: 999, overflow: "hidden", marginBottom: 12 }}>
              <div style={{ width: "60%", height: "100%", background: "#10b981" }} />
            </div>
            <p style={{ fontSize: 14 }}>Status: <strong>In Bonding Curve (60%)</strong></p>
          </section>
        )}

        {pendingTx && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
            <div style={{ background: "#111827", border: "1px solid #374151", borderRadius: 14, padding: 24, maxWidth: 460, width: "100%" }}>
              <h3 style={{ marginTop: 0 }}>Transaction Preview (No Signature Yet)</h3>
              <p style={{ color: "#94a3b8", fontSize: 14 }}>{pendingTx.summary}</p>
              <div style={{ background: "#090d16", padding: 14, borderRadius: 10, fontSize: 14, display: "grid", gap: 6, marginBottom: 16 }}>
                <div><strong>Chain:</strong> GIWA Sepolia (91342)</div>
                <div><strong>Action:</strong> {pendingTx.action}</div>
                <div><strong>Input:</strong> {pendingTx.inputAmount}</div>
                <div><strong>Expected Output:</strong> {pendingTx.expectedOutput}</div>
                <div><strong>Owner Fee ({pendingTx.ownerFeePercent}%):</strong> {pendingTx.ownerFeeAmount}</div>
                <div><strong>Estimated Gas:</strong> {pendingTx.estimatedGasEth}</div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setPendingTx(null)} style={{ ...btnStyle, flex: 1, background: "#374151" }}>Cancel</button>
                <button
                  onClick={() => {
                    setStatusMsg(`Preview confirmed for ${pendingTx.action} (${pendingTx.tokenSymbol}). Connect @ammora-protocol/sdk@0.4.4 signer to broadcast.`);
                    setPendingTx(null);
                  }}
                  style={{ ...btnStyle, flex: 1, background: "#10b981", color: "#052e16" }}
                >
                  Confirm & Sign
                </button>
              </div>
            </div>
          </div>
        )}

        {statusMsg && (
          <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: "#1e293b", color: "#e2e8f0", fontSize: 14 }}>
            {statusMsg}
          </div>
        )}
      </main>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 8,
  border: "1px solid #374151",
  background: "#090d16",
  color: "#f9fafb",
  fontSize: 14,
};

const btnStyle: React.CSSProperties = {
  padding: "11px 16px",
  borderRadius: 8,
  border: "none",
  background: "#2563eb",
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
};
