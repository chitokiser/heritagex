// src/topinfo.js
// opBNB 시세 · HEX 토큰 시세 · 전체 홀더수 · hexBank 보유 BNB 표시 (ethers v5/v6 호환)
// 부드럽게 실패(fail-soft)하도록 설계

;(function (g) {
  'use strict';
  if (g.__TopInfoV2Init) return; // double init 방지
  g.__TopInfoV2Init = true;

  // ---------- 주소/ABI ----------
  const cA = {
    pawexAddr:   "0xa100276E165895d09A58f7ea27321943F50e7E61", // PAW/HEX 거래소(가격 조회에 활용)
    hexbankAddr: "0xac900B54b9E05306DD2AaA679373e3284E9E930e", // hexBank
    hex:         "0xD4De91890BC01F99a81d67AB3e51fA8535417AEc", // HEX 토큰 주소 (참고용)
    paw:         "0xCC1ce312b7A7C4A78ffBf51F8fc0e087C1D4c72f", // PAW 토큰 주소 (참고용)
  };

  const cB = {
    // 거래소 컨트랙트: getprice()는 18decimals 기준 가격 반환(정책에 맞게 구성되었다고 가정)
    pawex: [
      "function getprice() view returns(uint256)",
      "function balance() view returns(uint256)"
    ],
    // hexBank: sum()를 전체 멤버/홀더 수 지표로 활용
    hexbank: [
      "function sum() view returns(uint256)",
      "function getprice() view returns(uint256)"
    ]
  };

  // ---------- 유틸 ----------
  function setText(id, text) {
    const el = g.document?.getElementById?.(id);
    if (el) el.textContent = text;
  }
  function shortError(e) {
    let msg = e?.data?.message || e?.error?.message || e?.message || "Unknown error";
    if (typeof msg === "string" && msg.includes("execution reverted:"))
      msg = msg.split("execution reverted:")[1].trim();
    return msg;
  }
  function fmt(n, d=2) {
    if (n === null || n === undefined || isNaN(n)) return "-";
    return Number(n).toFixed(d);
  }

  // ---------- 외부 가격 (BNB/USD) ----------
  async function httpGetJSON(url, params = {}, timeoutMs = 4000){
    const ctrl = ("AbortController" in g) ? new AbortController() : null;
    const t = ctrl ? setTimeout(()=>ctrl.abort(), timeoutMs) : null;
    try{
      const qs = Object.keys(params).length ? "?" + new URLSearchParams(params).toString() : "";
      const res = await fetch(url + qs, { signal: ctrl?.signal });
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } finally {
      if (t) clearTimeout(t);
    }
  }
  async function fetchBNBPrice(){
    // 1) CoinGecko
    try {
      const d = await httpGetJSON("https://api.coingecko.com/api/v3/simple/price", { ids: "binancecoin", vs_currencies: "usd" }, 4000);
      const p = parseFloat(d?.binancecoin?.usd);
      if (!isNaN(p) && p > 0) return p;
    } catch {}
    // 2) Binance
    try {
      const d2 = await httpGetJSON("https://api.binance.com/api/v3/ticker/price", { symbol: "BNBUSDT" }, 4000);
      const p2 = parseFloat(d2?.price);
      if (!isNaN(p2) && p2 > 0) return p2;
    } catch {}
    // 3) 캐시
    try {
      const cached = localStorage.getItem("__bnb_usd_cache");
      if (cached){
        const obj = JSON.parse(cached);
        if (obj && Date.now() - obj.ts < 30 * 60 * 1000) {
          const pc = Number(obj.usd);
          if (!isNaN(pc) && pc > 0) return pc;
        }
      }
    } catch {}
    return null;
  }

  // ---------- Provider 선택 (opBNB) ----------
  const OPBNB_RPCS = [
    "https://opbnb-mainnet-rpc.bnbchain.org",
    "https://opbnb-rpc.publicnode.com",
    "https://opbnb.blockpi.network/v1/rpc/public",
    "https://1rpc.io/opbnb"
  ];
  const NET_V6 = { chainId: 204, name: "opbnb" };
  const NET_V5 = { chainId: 204, name: "opbnb" };

  function makeReadProvider(url, timeoutMs = 4000){
    // ethers v6
    if (g.ethers && typeof g.ethers.JsonRpcProvider === "function") {
      return new g.ethers.JsonRpcProvider(url, NET_V6);
    }
    // ethers v5
    if (g.ethers && g.ethers.providers && typeof g.ethers.providers.StaticJsonRpcProvider === "function") {
      return new g.ethers.providers.StaticJsonRpcProvider({ url, timeout: timeoutMs }, NET_V5);
    }
    throw new Error("ethers.js not found");
  }
  async function healthCheck(p, timeoutMs){
    return Promise.race([
      p.getBlockNumber(),
      new Promise((_, rej)=>setTimeout(()=>rej(new Error("timeout")), timeoutMs))
    ]);
  }
  async function pickHealthyRpc(timeoutMs = 4000){
    for (const url of OPBNB_RPCS) {
      try {
        const p = makeReadProvider(url, timeoutMs);
        await healthCheck(p, timeoutMs);
        return p;
      } catch {}
    }
    return null;
  }
  let __readProvider = null;
  async function getReadProvider(){
    if (__readProvider) return __readProvider;
    __readProvider = await pickHealthyRpc();
    return __readProvider;
  }

  // ---------- 메인 데이터 로드 ----------
  async function topData() {
    try {
      // BNB/USD
      const bnbUsd = await fetchBNBPrice();
      if (typeof bnbUsd === "number" && bnbUsd > 0) {
        setText("info-bnbusd", fmt(bnbUsd, 2));
        try { localStorage.setItem("__bnb_usd_cache", JSON.stringify({ usd: bnbUsd, ts: Date.now() })); } catch {}
      } else {
        setText("info-bnbusd", "-");
      }

      // Provider
      const provider = await getReadProvider();
      if (!provider) {
        console.warn("[TopInfo] No healthy opBNB RPC; on-chain reads skipped.");
        return;
      }

      // 컨트랙트 인스턴스
      const ex   = new g.ethers.Contract(cA.pawexAddr,   cB.pawex,   provider);
      const bank = new g.ethers.Contract(cA.hexbankAddr, cB.hexbank, provider);

      // 병렬 조회
      const [priceR, holdersR, bankBalR] = await Promise.allSettled([
        bank.getprice(),                            // HEX 가격(정책상 18decimals 가정)
        bank.sum(),                               // 전체 홀더/멤버 수
        ex.balance()       // hexBank의 opBNB 보유량
      ]);

      // HEX 가격
      if (priceR.status === "fulfilled") {
        // 정책: getprice()가 1e18 기준 USD 가격이면 그대로 나눔
        const hexUsd = Number(priceR.value) / 1e18;
        setText("info-hexusd", isFinite(hexUsd) ? fmt(hexUsd, 4) : "-");
      } else {
        setText("info-hexusd", "-");
      }

      // 홀더수
      if (holdersR.status === "fulfilled") {
        setText("info-holders", holdersR.value.toString());
      } else {
        setText("info-holders", "-");
      }

      // hexBank의 opBNB 잔액
      if (bankBalR.status === "fulfilled") {
        const bnb = Number(bankBalR.value) / 1e18;
        setText("info-bankbnb", fmt(bnb, 4));
      } else {
        setText("info-bankbnb", "-");
      }
    } catch (e) {
      console.warn("[TopInfo] soft-fail:", shortError(e));
    }
  }

  // ---------- export ----------
  const NS = "TopInfo";
  const api = { topData, getReadProvider };
  g[NS] = g[NS] || api;
  if (!g.topData) g.topData = topData;

  // 자동 실행: 인포바가 있으면 실행
  g.addEventListener?.("load", () => {
    const need = g.document?.getElementById?.("info-bnbusd")
             || g.document?.getElementById?.("info-hexusd")
             || g.document?.getElementById?.("info-holders")
             || g.document?.getElementById?.("info-bankbnb");
    if (need) topData();
  });

})(window);
