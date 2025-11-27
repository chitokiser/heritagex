// SPDX-License-Identifier: MIT  
// ver1.0
pragma solidity >=0.7.0 <0.9.0;

interface Ipaw {     
  function balanceOf(address account) external view returns (uint256);
  function allowance(address owner, address spender) external view returns (uint256);
  function transfer(address recipient, uint256 amount) external returns (bool);
  function approve(address spender, uint256 amount) external returns (bool);
  function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

contract hexNFT {
  Ipaw paw;
  uint256 public tax;  
  uint256 public allow;
  address public hbank; 
  address public admin;
  uint256 public sum;  //수수료 잔고현황
  uint256 public nid;   
  mapping (uint => nft) public nfts;
  mapping (address => uint) public staff;
  mapping (address => uint) public fa;
 

     

    /* ───────────── Constructor ───────────── */
    constructor(address _paw, address _hexbank) {
        paw = Ipaw(_paw);
        hbank   = _hexbank;
        admin = msg.sender;
        staff[msg.sender] = 10; // 최고등급
        
    }
       
    struct nft {
        uint nid;      
        string name;
        uint256 price;  //오너가 결정
        uint256 depo;  //외부 굳즈 판매실적 저작권 판매실적
        uint256 total; //토탈수당 이 수치를 보고 거래에 참고함
        address owner;  //현재 주인
        bool trade; //거래 가능 여부 
        
    }

  function staffup(address _staff, uint8 num) public {  
    require(admin == msg.sender, "no admin"); 
    staff[_staff] = num;
  }   

  function faup(address _fa) public {   //외부에서 카드별 depoup
    require(admin == msg.sender, "no admin"); 
    fa[_fa] = 5;
  }   
  
   function depoup(uint _nid,uint amount) public {   //외부에서 카드별 depoup
    require(fa[msg.sender]>= 5, "no hexNFT family"); 
    nfts[_nid].depo += amount;
    nfts[_nid].total += amount;
    
  }   
   
  function tradeOn(uint _nid) public {  //카드 판매여부
    require( nfts[_nid].owner == msg.sender , "no owner");
     nfts[_nid].trade = true;
  }

     
  function tradeOff(uint _nid) public {  
    require( nfts[_nid].owner == msg.sender , "no owner");
     nfts[_nid].trade = false;
  }
 
  function bankup(address _bank) public {  
    require(staff[msg.sender] >= 5, "no staff");
    hbank = _bank;  
  }
  
    function priceSet(uint _nid,uint _price) public  {  
    require(nfts[_nid].owner == msg.sender, "No owner");  
    nfts[_nid].price = _price; 
    
}

    function nameSet(uint _nid,string memory _name) public  {  
    require(nfts[_nid].owner == msg.sender, "No owner");  
    nfts[_nid].name = _name; 
    
}


  function crateNFT(uint _price,string memory _name) public  {  
    require(staff[msg.sender] >= 5, "no staff");  
     nfts[nid].nid = nid;
     nfts[nid].name = _name;
     nfts[nid].price = _price; 
     nfts[nid].depo = 0; 
     nfts[nid].total = 0;
     nfts[nid].owner = msg.sender; 
     nfts[nid].trade = true;
     nid += 1; 
}


  function buyNft(uint _nid) public  {  
    uint pay = nfts[_nid].price; 
    address owner = nfts[_nid].owner; 
    require(nfts[_nid].trade == true, "Not for sale");  
    paw.approve(msg.sender, pay); 
    uint256 allowance = paw.allowance(msg.sender, address(this));
    require(allowance >= pay, "Check the token allowance");
    paw.transferFrom(msg.sender, address(this), pay);  
    nfts[_nid].owner = msg.sender;  //오너 교체
    paw.transfer(owner,pay*80/100);
    sum += pay*20/100; //누적 수수료 수익 20%적립
    tax += pay*20/100;

}

  function sellNft(uint _nid) public  {  
    require(nfts[_nid].owner == msg.sender, "No owner");  
    nfts[_nid].trade = true; 
    
}


function tranferpaw()public {
require(tax >= g1(), "no staff");
paw.transfer(hbank,tax);
tax = 0;
    
}
function withdraw(uint _nid) public {    
    uint pay =  nfts[_nid].depo;
    require(pay <= g1(), "Not enough Paw");  
    require(nfts[_nid].owner == msg.sender, "No owner");  
    nfts[_nid].depo = 0;
    paw.transfer(msg.sender,pay);
}


function g1() public view virtual returns(uint256) {  
    return paw.balanceOf(address(this));
}


function g9(uint _nid) public view returns(uint) {  
    return nfts[_nid].depo;
}  


function deposit() external payable {}
}
