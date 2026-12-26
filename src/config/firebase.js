import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from "firebase/auth";
import { collection, doc, getDocs, getFirestore, query, setDoc, where } from "firebase/firestore";
import { toast } from "react-toastify";

const firebaseConfig = {
  apiKey: "AIzaSyBLtnXwkbIMuokDz4stwdwjjaUKmsiwz7g",
  authDomain: "chat-app-rg-74c52.firebaseapp.com",
  projectId: "chat-app-rg-74c52",
  storageBucket: "chat-app-rg-74c52.firebasestorage.app",
  messagingSenderId: "639218362961",
  appId: "1:639218362961:web:6077fb1505f78c23b4a670"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=getFirestore(app);

const formatError = (error) =>
  error?.code?.split('/')[1]?.replaceAll('-', ' ') || error?.message || "Something went wrong";

const signup = async(username ,email,password)=> {
try{
    const res= await createUserWithEmailAndPassword(auth ,email,password);
    const user=res.user;
    await setDoc(doc(db,"users",user.uid),{
       id:user.uid,
       username:username.toLowerCase(),
       email,
       name:"",
       avatar:"",
       bio:"Hey, There i am using chat app",
       lastSeen:Date.now()
    })
    await setDoc(doc(db,"chats",user.uid),{
        chatData:[]
    })

} catch(error){
    console.error(error);
    toast.error(formatError(error));
}
}
const login=async(email,password)=>{
    try{
        await signInWithEmailAndPassword(auth,email,password)

    }catch (error){
        console.error(error);
        toast.error(formatError(error));
    }
}
const logout=async()=>{
  
  try{
await  signOut(auth)
  }
  catch (error){
        console.error(error);
        toast.error(formatError(error));
    }
}
const resetPass=async(email)=>{
    if(!email){
        toast.error("Enter your email");
        return null;
    }
    try {
        const userRef=collection(db,'users'); 
        const q=query(userRef,where("email","==",email));
        const querySnap=await getDocs(q);
        if(!querySnap.empty){
            await sendPasswordResetEmail(auth,email)
            toast.success("reset email sent")
        }
        else{
            toast.error("email doesn't exists")
        }
    } catch (error) {
        toast.error(error.message);
    }
}
export{signup,login,logout,resetPass,auth,db}