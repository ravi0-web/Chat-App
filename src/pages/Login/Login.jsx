import React from 'react'
import './Login.css'

import assets from '../../assets/assets'
import { signup } from '../../config/firebase'
import { login } from '../../config/firebase'
import { resetPass } from '../../config/firebase'

const Login = () => {
  const [currState,setCurrState] = React.useState('Sign Up')
  const [userName,setUsername] = React.useState("");
  const [email,setEmail] = React.useState("");
  const [password,setPassword] = React.useState("");

  const onSubmitHandler = (event)=>{
    event.preventDefault();
    if (currState === 'Sign Up') {
      signup(userName, email, password);
    }
    else{
      login(email,password);
    }
  }
  return (
    <div className='login'>
    <img src={assets.logo_big} alt="" className="logo" />
    <form className="login-form" onSubmit={onSubmitHandler}>
       <h2>{currState}</h2> 
     {currState==='Sign Up'? (
        <input onChange={(e)=>setUsername(e.target.value)} value={userName} type="text" placeholder='username' className="form-input" required/>
      ) : null}
    <input onChange={(e)=>setEmail(e.target.value)} value={email} type="email" placeholder='email' className="form-input" required/>
    <input  onChange={(e)=>setPassword(e.target.value)} value={password}type="password" placeholder='password' className="form-input" required/>
    <button type="submit">{currState==='Sign Up'? 'create Account':'Login'}</button>
    <div className="login-term">
        <input type="checkbox" required/>
        <p>I agree to the <span>Terms of Service</span> and <span>Privacy Policy</span></p>
    </div>
    <div className="login-forgot">
      {
        currState==='Sign Up'? <p className="login-toggle">Already have an account? <span onClick={() => setCurrState('Login')}>Login here</span></p>
         :<p className="login-toggle">Create an account <span onClick={() => setCurrState('Sign Up')}>Click here</span></p>
   
      }
      {currState=== "Login" ?<p className="login-toggle">Forget Password <span onClick={() => resetPass(email)}>reset here</span></p>:null}
          </div>
    
    </form>
    </div>
  )
}

export default Login
