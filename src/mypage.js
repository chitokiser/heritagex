// mypage.js — hexBank integration (mobile-friendly)
(function (g) {
  const { ethers } = g;

  const ADDR = {
    hexbank: "0xac900B54b9E05306DD2AaA679373e3284E9E930e",  //hexbank
    hextoken: "0xD4De91890BC01F99a81d67AB3e51fA8535417AEc", //hextoken
    pawtoken: "0xCC1ce312b7A7C4A78ffBf51F8fc0e087C1D4c72f", //pawtoken
  };

  const ABI = {
    hexbank: [
      "function g1() view returns(uint256)",
      "function g3() view returns(uint)",
      "function g6() view returns(uint256)",
      "function g8(address) view returns(uint)",
      "function g9(address) view returns(uint)",
      "function g10() view returns(uint256)",
      "function g11() view returns(uint256)",
      "function allow() view returns(uint256)",
      "function allowt(address) view returns(uint256)",
      "function getprice() view returns(uint256)",
      "function gettime() view returns(uint256)",
      "function withdraw()",
      "function buyhex(uint) returns(bool)",
      "function sellhex(uint) returns(bool)",
      "function getpay(address) view returns(uint256)",
      "function allowcation() returns(bool)",
      "function getlevel(address) view returns(uint)",
      "function getmento(address) view returns(address)",
      "function memberjoin(address)",
      "function myinfo(address) view returns(uint256,uint256,uint256,address,uint256)",
      "function levelup()",
      "function buffing()",
      "function getmymenty(address) view returns(address[])"
    ],
    erc20: ["function balanceOf(address) view returns (uint256)"],
  };

  let provider, signer, hexbank, paw, hex;

  function extractRevertReason(error) {
    if (error?.error?.data?.message) return error.error.data.message.replace("execution reverted: ", "");
    if (error?.data?.message) return error.data.message.replace("execution reverted: ", "");
    if (error?.message?.includes("execution reverted:")) return error.message.split("execution reverted:")[1].trim();
    return "알 수 없는 오류가 발생했습니다.";
  }

  async function ensureOpBNB(userProvider) {
    const net = await userProvider.getNetwork();
    if (Number(net.chainId) === 204) return;
    try {
      await g.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0xCC" }] });
    } catch {
      await g.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [{
          chainId: "0xCC",
          rpcUrls: ["https://opbnb-mainnet-rpc.bnbchain.org"],
          chainName: "opBNB",
          nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
          blockExplorerUrls: ["https://opbnbscan.com"]
        }]
      });
    }
  }

  async function initialize() {
    if (signer) return;
    if (!g.ethereum) { alert("지갑이 설치되어 있지 않습니다. MetaMask/Rabby를 설치해주세요."); return; }

    provider = new ethers.providers.Web3Provider(g.ethereum, "any");
    try { await provider.send("eth_requestAccounts", []); }
    catch (e) {
      alert("지갑 연결이 거부되었습니다.");
      throw e;
    }
    await ensureOpBNB(provider);
    signer = provider.getSigner();

    hexbank = new ethers.Contract(ADDR.hexbank, ABI.hexbank, signer);
    paw     = new ethers.Contract(ADDR.pawtoken, ABI.erc20,   signer);
    hex     = new ethers.Contract(ADDR.hextoken, ABI.erc20,   signer);
  }

  async function MemberLogin() {
    await initialize();
    const user = await signer.getAddress();

    const [totalpaw, depo, level, mento, exp] = await hexbank.myinfo(user);
    const levelexp = (2 ** level) * 10000;

    const hexBal = await hex.balanceOf(user);
    const pawBal = await paw.balanceOf(user);

    const el = (id) => document.getElementById(id);

    el("Mypaw").innerText     = (Number(pawBal) / 1e18).toFixed(2);
    el("Myhex").innerText     = String(hexBal);
    el("Mymento").innerText   = String(mento);
    el("Mylev").innerText     = String(level);
    el("Mylev2").innerText    = String(level);
    el("Exp").innerText       = String(exp);
    el("Expneeded").innerText = String(levelexp);
    el("Mypoint").innerText   = String(depo / 1e18);

    const pct = Math.max(0, Math.min(100, (Number(exp) / Math.max(1, Number(levelexp))) * 100));
    el("LevelBar").style.width = `${pct}%`;
  }

  async function Levelup() {
    try {
      await initialize();
      const tx = await hexbank.levelup();
      await tx.wait();
      alert("레벨 업 성공!");
      location.reload();
    } catch (e) {
      alert("레벨 업 실패: " + extractRevertReason(e));
    }
  }

  async function Bonuswithdraw() {
    try {
      await initialize();
      const tx = await hexbank.withdraw();
      await tx.wait();
      alert("보너스 인출 완료");
      location.reload();
    } catch (e) {
      alert(extractRevertReason(e));
    }
  }

  async function Buff() {
    try {
      await initialize();
      const tx = await hexbank.buffing();
      await tx.wait();
      alert("버프 성공!");
    } catch (e) {
      alert(extractRevertReason(e));
    }
  }

  async function fetchAddresses() {
    try {
      await initialize();
      const user = await signer.getAddress();
      const addresses = await hexbank.getmymenty(user);
      const list = document.getElementById("addressList");
      list.innerHTML = "";

      if (!addresses || !addresses.length) {
        const li = document.createElement("li");
        li.textContent = "멘티를 찾을 수 없습니다.";
        li.className = "list-group-item";
        list.appendChild(li);
        return;
      }
      addresses.forEach(addr => {
        const li = document.createElement("li");
        li.textContent = addr;
        li.className = "list-group-item";
        list.appendChild(li);
      });
    } catch (e) {
      alert(extractRevertReason(e));
    }
  }

  async function Buyhex() {
    try {
      await initialize();
      const amount = parseInt(document.getElementById("buyAmount")?.value ?? "0", 10);
      if (!Number.isFinite(amount) || amount <= 0) { alert("올바른 수량을 입력하세요."); return; }
      const tx = await hexbank.buyhex(amount);
      await tx.wait();
      alert("HEX 구매 성공!");
      location.reload();
    } catch (e) {
      alert(extractRevertReason(e));
    }
  }

  async function Sellhex() {
    try {
      await initialize();
      const amount = parseInt(document.getElementById("sellAmount")?.value ?? "0", 10);
      if (!Number.isFinite(amount) || amount <= 0) { alert("올바른 수량을 입력하세요."); return; }
      const tx = await hexbank.sellhex(amount);
      await tx.wait();
      alert("HEX 판매 성공!");
      location.reload();
    } catch (e) {
      alert(extractRevertReason(e));
    }
  }
  
  async function Memberjoin() {
    try {
      await initialize();
      const mentoAddress = document.getElementById("mentoAddress").value;
      if (!ethers.utils.isAddress(mentoAddress)) { alert("올바른 멘토 주소를 입력하세요."); return; }
      const tx = await hexbank.memberjoin(mentoAddress);
      await tx.wait();
      alert("멤버로 성공적으로 가입했습니다!");
      location.reload();
    } catch (e) {
      alert(extractRevertReason(e));
    }
  }
  
  async function Allowcation() {
    try {
      await initialize();
      const tx = await hexbank.allowcation();
      await tx.wait();
      alert("보상을 성공적으로 수령했습니다!");
      location.reload();
    } catch (e) {
      alert(extractRevertReason(e));
    }
  }

  g.addEventListener("load", async () => {
    try { await initialize(); await MemberLogin(); }
    catch (e) { console.warn("init/login failed", e); }
  });

  // Expose for inline onclicks
  g.MemberLogin    = MemberLogin;
  g.Levelup        = Levelup;
  g.Bonuswithdraw  = Bonuswithdraw;
  g.Buff           = Buff;
  g.fetchAddresses = fetchAddresses;
  g.Buyhex         = Buyhex;
  g.Sellhex        = Sellhex;
  g.Memberjoin     = Memberjoin;
  g.Allowcation    = Allowcation;

  g.onerror = function (message, source, lineno, colno, error) {
    console.error("Global error:", message, error);
  };
})(window);
