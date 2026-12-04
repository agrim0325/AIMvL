from fastapi import Header, HTTPException, status

def get_token_from_header(authorization: str = Header(None)) -> dict:
    """Extract token from Authorization header"""
    if not authorization:
        return {"authorization": None}
    
    # Bearer token format: "Bearer <token>"
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication header format"
        )
    
    return {"authorization": parts[1]}
