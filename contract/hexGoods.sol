// SPDX-License-Identifier: MIT  
// ver1.0
pragma solidity >=0.7.0 <0.9.0;

interface Ihexbank {     
function getlevel(address user) external view returns(uint);
}

interface Ipaw {     
  function balanceOf(address account) external view returns (uint256);
  function allowance(address owner, address spender) external view returns (uint256);
  function transfer(address recipient, uint256 amount) external returns (bool);
  function approve(address spender, uint256 amount) external returns (bool);
  function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

interface IhexNFT {     
  function depoup(uint _nid,uint amount) external;  //해당 NFT에 저작권료 배당
  function allowance(address owner, address spender) external view returns (uint256);
  function transfer(address recipient, uint256 amount) external returns (bool);
  function approve(address spender, uint256 amount) external returns (bool);
  function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

contract hexGoods {
  Ipaw paw;
  Ihexbank hexbank;
  IhexNFT hexNFT;
  uint256 public total;  //누적판매금액
  uint256 public sum;  //누적판매수량
  uint256 public allow;
  address public hbank; 
  address public admin;
  uint256 public gid;   
  mapping (uint => good) public gs; //gid를 key로하여 데이타 호출
  mapping (address => uint) public staff;


     

    /* ───────────── Constructor ───────────── */
 constructor(address _paw, address _hexbank, address _hexNFT) {
    paw     = Ipaw(_paw);
    hexbank = Ihexbank(_hexbank); // ← 인터페이스로 캐스팅
    hexNFT  = IhexNFT(_hexNFT);   // ← 이것도 캐스팅 필요
    hbank   = _hexbank;           // 수취 계좌는 address 그대로 OK
    admin   = msg.sender;
    staff[msg.sender] = 10;
}

       
    struct good {
        uint gid;      //id
        string name;  //굿즈 이름
        uint256 price;  //오너가 결정
        uint256 stock; //재고 개수
    }

  function staffup(address _staff, uint8 num) public {  
    require(admin == msg.sender, "no admin"); 
    staff[_staff] = num;
  }   



   function setstock(uint _gid,uint _stock) public {  
     require(staff[msg.sender] >= 5, "no staff");
     gs[_gid].price = _stock;
  }
   
  function setprice(uint _gid,uint _price) public {  
     require(staff[msg.sender] >= 5, "no staff");
     gs[_gid].price = _price;
  }

    function setname(uint _gid,string memory _name) public {  
     require(staff[msg.sender] >= 5, "no staff");
     gs[_gid].name = _name;
  }

     
 
  function bankup(address _bank) public {  
    require(staff[msg.sender] >= 5, "no staff");
    hbank = _bank;  
  }

  function crategoods(uint _price,string memory _name,uint _stock) public  {  
    require(staff[msg.sender] >= 5, "no staff");  
     gs[gid].gid = gid;
      gs[gid].name = _name;
       gs[gid].price= _price;
      gs[gid].stock = _stock;
     gid += 1; 
  }

  function buyGoods(uint256 _gid) public  {  
     good storage g = gs[gid]; 
    require(g.stock  > 0, "sold out");  
    require(g.price  >= g3(msg.sender), "Not enough tokens");
    uint256 pay = g.price;
    paw.approve(msg.sender, pay); 
    uint256 allowance = paw.allowance(msg.sender, address(this));
    require(allowance >= pay, "Check the token allowance");
    paw.transferFrom(msg.sender, address(this), pay);  
    sum += 1;
    total += pay;
    gs[gid].stock -= 1;
    hexNFT.depoup(_gid,pay*90/10);

}


function withdraw() public {  
    require(staff[msg.sender] >= 5, "no staff");    
    uint pay =  g1();
    paw.transfer(msg.sender,pay*90/100);
    paw.transfer(hbank,pay*10/100);
}




function g1() public view virtual returns(uint256) {  
    return paw.balanceOf(address(this));
}
function g3(address user) public view returns(uint) {  
    return paw.balanceOf(user);
}  


function deposit() external payable {}
}
