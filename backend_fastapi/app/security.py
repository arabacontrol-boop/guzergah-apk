import jwt, datetime, pyotp
from passlib.context import CryptContext
SECRET="DEGISTIR-guclu-secret"; ALG="HS256"
pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
def hash_pw(p): return pwd.hash(p)
def verify_pw(p,h): return pwd.verify(p,h)
def token(uid, rol): return jwt.encode({"uid":uid,"rol":rol,"exp":datetime.datetime.utcnow()+datetime.timedelta(days=7)}, SECRET, algorithm=ALG)
def decode(t): return jwt.decode(t, SECRET, algorithms=[ALG])
def new_2fa(): return pyotp.random_base32()
def check_2fa(s,c): return pyotp.TOTP(s).verify(c)
