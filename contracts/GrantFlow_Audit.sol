pragma solidity ^0.8.24;

import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract SilentGrantTracker is ZamaEthereumConfig {
    
    struct GrantData {
        string grantName;                    
        euint32 encryptedAmount;        
        uint256 budgetAllocation;          
        uint256 actualSpent;          
        string grantDescription;            
        address grantCreator;               
        uint256 creationTimestamp;             
        uint32 decryptedAmount; 
        bool isAudited; 
    }
    

    mapping(string => GrantData) public grantData;
    
    string[] public grantIds;
    
    event GrantDataCreated(string indexed grantId, address indexed creator);
    event AuditCompleted(string indexed grantId, uint32 decryptedAmount);
    
    constructor() ZamaEthereumConfig() {
    }
    
    function createGrantData(
        string calldata grantId,
        string calldata grantName,
        externalEuint32 encryptedAmount,
        bytes calldata inputProof,
        uint256 budgetAllocation,
        uint256 actualSpent,
        string calldata grantDescription
    ) external {
        require(bytes(grantData[grantId].grantName).length == 0, "Grant data already exists");
        
        require(FHE.isInitialized(FHE.fromExternal(encryptedAmount, inputProof)), "Invalid encrypted input");
        
        grantData[grantId] = GrantData({
            grantName: grantName,
            encryptedAmount: FHE.fromExternal(encryptedAmount, inputProof),
            budgetAllocation: budgetAllocation,
            actualSpent: actualSpent,
            grantDescription: grantDescription,
            grantCreator: msg.sender,
            creationTimestamp: block.timestamp,
            decryptedAmount: 0,
            isAudited: false
        });
        
        FHE.allowThis(grantData[grantId].encryptedAmount);
        
        FHE.makePubliclyDecryptable(grantData[grantId].encryptedAmount);
        
        grantIds.push(grantId);
        
        emit GrantDataCreated(grantId, msg.sender);
    }
    
    function completeAudit(
        string calldata grantId, 
        bytes memory abiEncodedClearAmount,
        bytes memory decryptionProof
    ) external {
        require(bytes(grantData[grantId].grantName).length > 0, "Grant data does not exist");
        require(!grantData[grantId].isAudited, "Grant already audited");
        
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(grantData[grantId].encryptedAmount);
        
        FHE.checkSignatures(cts, abiEncodedClearAmount, decryptionProof);
        
        uint32 decodedAmount = abi.decode(abiEncodedClearAmount, (uint32));
        
        grantData[grantId].decryptedAmount = decodedAmount;
        grantData[grantId].isAudited = true;
        
        emit AuditCompleted(grantId, decodedAmount);
    }
    
    function getEncryptedAmount(string calldata grantId) external view returns (euint32) {
        require(bytes(grantData[grantId].grantName).length > 0, "Grant data does not exist");
        return grantData[grantId].encryptedAmount;
    }
    
    function getGrantData(string calldata grantId) external view returns (
        string memory grantName,
        uint256 budgetAllocation,
        uint256 actualSpent,
        string memory grantDescription,
        address grantCreator,
        uint256 creationTimestamp,
        bool isAudited,
        uint32 decryptedAmount
    ) {
        require(bytes(grantData[grantId].grantName).length > 0, "Grant data does not exist");
        GrantData storage data = grantData[grantId];
        
        return (
            data.grantName,
            data.budgetAllocation,
            data.actualSpent,
            data.grantDescription,
            data.grantCreator,
            data.creationTimestamp,
            data.isAudited,
            data.decryptedAmount
        );
    }
    
    function getAllGrantIds() external view returns (string[] memory) {
        return grantIds;
    }
    
    function isAvailable() public pure returns (bool) {
        return true;
    }
}