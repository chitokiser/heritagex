// SPDX-License-Identifier: MIT
// ver1.1 (fixed stock/fee/buyGoods logic)
pragma solidity >=0.7.0 <0.9.0;

interface Ihexbank {
    function getlevel(address user) external view returns (uint);
    function depoup(address _user, uint _depo) external;
    function getmento(address user) external view returns (address);
    function expUp(address _user, uint _exp) external;
}

interface Ipaw {
    function balanceOf(address account) external view returns (uint256);
    function allowance(address owner, address spender) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

interface IhexNFT {
    // 해당 NFT에 저작권료 배당
    function depoup(uint _nid,uint amount) external;

    // 아래는 현재 컨트랙트에서는 사용하지 않지만, 기존 인터페이스 유지용
    function allowance(address owner, address spender) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

contract hexGoods {
    Ipaw    public paw;
    Ihexbank public hexbank;
    IhexNFT  public hexNFT;

    uint256 public total;  // 누적 판매금액(PAW 단위)
    uint256 public sum;    // 누적 판매수량
    uint256 public waa;    // Withdrawable amount (관리자 정산분)
    uint256 public tax;    // 세금/저작권 관련 적립분

    address public hbank;  // 세금 수취 주소
    address public admin;

    uint256 public gid;    // 상품 ID 카운터
    uint256 public fee;    // 수수료율 (%). pay*fee/100

    struct good {
        uint gid;          // 상품 id
        uint nid;          // 연결된 NFT nid (저작권 배당용)
        string name;       // 굿즈 이름
        uint256 price;     // 개당 가격(PAW, 18dec)
        uint256 stock;     // 재고 수량
    }

    // gid => good 구조체
    mapping (uint => good) public gs;

    // staff 권한: 5 이상 = 매니저, 10 = 최고 관리자
    mapping (address => uint) public staff;

    /* ───────────── Constructor ───────────── */
    constructor(address _paw, address _hexbank, address _hexNFT) {
        paw     = Ipaw(_paw);
        hexbank = Ihexbank(_hexbank);
        hexNFT  = IhexNFT(_hexNFT);

        // 기본 세금 수취 계좌 (필요 시 bankup()으로 변경 가능)
        hbank   = _hexNFT;

        admin   = msg.sender;
        staff[msg.sender] = 10; // 배포자 최고 권한
        fee = 10;               // 10% 기본값
    }

    /* ───────────── Staff 관리 ───────────── */

    function staffup(address _staff, uint8 num) public {
        require(admin == msg.sender, "no admin");
        staff[_staff] = num;
    }

    /* ───────────── 상품 정보 설정 ───────────── */

    // 재고 설정
    function setstock(uint _gid,uint _stock) public {
        require(staff[msg.sender] >= 5, "no staff");
        gs[_gid].stock = _stock;
    }

    // 가격 설정
    function setprice(uint _gid,uint _price) public {
        require(staff[msg.sender] >= 5, "no staff");
        gs[_gid].price = _price;
    }

    // 연결 NFT nid 설정
    function setnid(uint _gid,uint _nid) public {
        require(staff[msg.sender] >= 5, "no staff");
        gs[_gid].nid = _nid;
    }

    // 이름 설정
    function setname(uint _gid,string memory _name) public {
        require(staff[msg.sender] >= 5, "no staff");
        gs[_gid].name = _name;
    }

    // 세금 수취 계좌 변경
    function bankup(address _bank) public {
        require(staff[msg.sender] >= 5, "no staff");
        hbank = _bank;
    }

    // 수수료율 변경 (0~50% 범위만 허용)
    function feeup(uint256 _fee) public {
        require(staff[msg.sender] >= 5, "no staff");
        require(_fee <= 50, "fee too high");
        fee = _fee;
    }

    // 새 상품 등록
    function crategoods(uint _price,string memory _name,uint _stock,uint _nid) public {
        require(staff[msg.sender] >= 5, "no staff");

        gs[gid].gid   = gid;
        gs[gid].name  = _name;
        gs[gid].price = _price;
        gs[gid].stock = _stock;
        gs[gid].nid   = _nid;

        gid += 1;
    }

    /* ───────────── 구매 로직 ───────────── */

    function buyGoods(uint256 _gid) public {
        require(_gid < gid, "invalid gid");

        good storage g = gs[_gid];

        require(g.stock  > 0, "sold out");
        require(g.price <= g3(msg.sender), "Not enough tokens");
        require(hexbank.getlevel(msg.sender) >= 1, "No member");
        require(fee * 2 <= 100, "invalid fee");

        uint256 pay = g.price;

        // 사용자 → 이 컨트랙트로 토큰 이동 (프론트에서 미리 approve 되어 있어야 함)
   
      paw.approve(msg.sender, pay);
      uint256 allowance = paw.allowance(msg.sender, address(this)); 
      require(allowance >= pay, "Check the token allowance"); 
      paw.transferFrom(msg.sender, address(this), pay);

        uint nid = g.nid;

        sum   += 1;
        total += pay;

        // 재고 1 감소 (전역 gid가 아니라 인자로 받은 _gid 사용)
        gs[_gid].stock -= 1;

        // 수수료·배당 계산
        uint256 amount = pay * fee / 100;

        // 1) NFT 저작권자에게 배당
        hexNFT.depoup(nid, amount);
        tax += amount;

        // 2) 플랫포머/운영자 정산분
        //    pay = amount(저작권) + amount(멘토) + 나머지(플랫포머)
        //    => 플랫포머분 = pay - 2*amount
        waa += pay - (amount * 2);

        // 3) 멘토 수익 발생 + 경험치
        address mymento = hexbank.getmento(msg.sender);
        if(mymento != address(0)) {
            hexbank.depoup(mymento, amount);  // 멘토수익
        }
        hexbank.expUp(msg.sender, amount / 1e16);  // 100PAW에 10000EXP
    }

    /* ───────────── 정산 출금 (관리자) ───────────── */

    function Withdraw() public {
        require(staff[msg.sender] >= 5, "no staff");
        require(g1() >= waa + tax, "Not enough paw");

        // 운영자 정산분
        if(waa > 0){
            paw.transfer(msg.sender, waa);
            waa = 0;
        }

        // 세금/저작권용 수취 계좌로 송금
        if(tax > 0){
            paw.transfer(hbank, tax);
            tax = 0;
        }
    }

    /* ───────────── View 함수 ───────────── */

    // 이 컨트랙트에 쌓인 PAW 잔고
    function g1() public view returns(uint256) {
        return paw.balanceOf(address(this));
    }

    // 사용자 지갑의 PAW 잔고
    function g3(address user) public view returns(uint) {
        return paw.balanceOf(user);
    }

    // BNB 수신 (혹시라도)
    function deposit() external payable {}
}
