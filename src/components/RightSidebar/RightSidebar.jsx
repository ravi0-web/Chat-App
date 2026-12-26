import React, { useContext } from 'react'
import assets from '../../assets/assets'
import './RightSidebar.css'
import { logout } from '../../config/firebase'
import { AppContext } from '../../context/AppContext'

const RightSidebar = () => {
  const { chatuser, messages, profileVisible, setProfileVisible } = useContext(AppContext);
  const msgImages = messages.filter((message) => message.image);

  return chatuser ? (
    <div className={`rs ${profileVisible ? "mobile-visible" : "mobile-hidden"}`}>
      <img onClick={() => setProfileVisible(false)} src={assets.arrow_icon} alt="Back" className="rs-back" />
      <div className="rs-profile">
        <img
          src={chatuser.userData?.avatar || assets.avatar_icon}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = assets.avatar_icon;
          }}
          alt=""
        />
        <h3>{chatuser.userData?.name || chatuser.userData?.username}{Date.now() - (chatuser.userData?.lastSeen?.toMillis?.() ?? chatuser.userData?.lastSeen) <= 70000 ? <img src={assets.green_dot} className='dot' alt='' /> : null}</h3>
        <p>{chatuser.userData?.bio}</p>
      </div>
      <hr />
      <div className="rs-media">
        <p>Media</p>
        <div>
          {msgImages.map((message, index) => (
            <img
              src={message.image}
              alt="Shared in chat"
              key={`${message.image}-${index}`}
            />
          ))}
        </div>
      </div>
      <button onClick={() => logout()}>Logout</button>
    </div>
  ) : (
    <div className={`rs ${profileVisible ? "mobile-visible" : "mobile-hidden"}`}>
      <img onClick={() => setProfileVisible(false)} src={assets.arrow_icon} alt="Back" className="rs-back" />
      <button onClick={() => logout()}>Logout</button>
    </div>
  )
}

export default RightSidebar
