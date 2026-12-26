import React, { useContext, useState } from 'react'
import './LeftSidebar.css'
import assets from '../../assets/assets'
import { useNavigate } from 'react-router-dom'
import { arrayUnion, collection, doc, getDoc, getDocs, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore'
import { db, logout } from '../../config/firebase'
import { AppContext } from '../../context/AppContext'
import { toast } from 'react-toastify'

const LeftSidebar = () => {
  const navigate = useNavigate();
  const { userData, chatData, messagesId, setChatUser, setMessagesId, chatVisible, setChatVisible, profileVisible, setProfileVisible } = useContext(AppContext);
  const [user, setUser] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isExistingChat = (id) =>
    id === userData?.id || chatData?.some((chat) => chat.rId === id);

  const inputHandler = async (e) => {
    try {
      const input = e.target.value.trim();
      if (!input) {
        setShowSearch(false);
        setUser(null);
        return;
      }

      setShowSearch(true);
      const q = query(collection(db, 'users'), where('username', '==', input.toLowerCase()));
      const querySnap = await getDocs(q);
      if (!querySnap.empty) {
        const foundUser = { ...querySnap.docs[0].data(), id: querySnap.docs[0].id };
        setUser(isExistingChat(foundUser.id) ? null : foundUser);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const addChat = async () => {
    if (!userData?.id || !user?.id || isExistingChat(user.id)) return;

    try {
      const messageRef = doc(collection(db, 'messages'));
      const batch = writeBatch(db);
      const updatedAt = Date.now();

      batch.set(messageRef, { createdAt: serverTimestamp(), messages: [] });
      batch.update(doc(db, 'chats', user.id), {
        chatData: arrayUnion({ messageId: messageRef.id, rId: userData.id, updatedAt, messageSeen: true }),
      });
      batch.update(doc(db, 'chats', userData.id), {
        chatData: arrayUnion({ messageId: messageRef.id, rId: user.id, updatedAt, messageSeen: true }),
      });

      await batch.commit();
      setChat({
        messageId: messageRef.id,
        lastMessage: '',
        rId: user.id,
        updatedAt,
        messageSeen: true,
        userData: user,
      });
      setUser(null);
      setShowSearch(false);
    } catch (error) {
      console.error('Failed to create chat:', error);
      toast.error(error.message || 'Failed to start chat.');
    }
  };

  const setChat = async (item) => {
    setMessagesId(item.messageId);
    setChatUser(item);
    setChatVisible(true);
    setProfileVisible(false);

    try {
      const userChatsRef = doc(db, 'chats', userData.id);
      const userChatsSnapshot = await getDoc(userChatsRef);
      if (!userChatsSnapshot.exists()) return;

      const chatData = userChatsSnapshot.data().chatData || [];
      const chatIndex = chatData.findIndex((chat) => chat.messageId === item.messageId);
      if (chatIndex === -1 || chatData[chatIndex].messageSeen) return;

      const updatedChatData = [...chatData];
      updatedChatData[chatIndex] = { ...updatedChatData[chatIndex], messageSeen: true };
      await updateDoc(userChatsRef, {
        chatData: updatedChatData,
      });
    } catch (error) {
      console.error('Failed to mark chat as seen:', error);
      toast.error(error.message || 'Failed to update chat status.');
    }
  }
  return (
    <div className={`ls ${chatVisible || profileVisible ? "mobile-hidden" : ""}`}>
      <div className="ls-top">
        <div className="ls-nav">
          <img src={assets.logo} alt="Logo" className="logo" />
          <div className={`menu ${menuOpen ? "open" : ""}`}>
            <img onClick={() => setMenuOpen((open) => !open)} src={assets.menu_icon} alt="Menu" />
            <div className="sub-menu">
              <p onClick={() => { setMenuOpen(false); navigate('/profile'); }}>Edit Profile</p><hr />
              <p onClick={() => { setMenuOpen(false); logout(); }}>Logout</p>
            </div>
          </div>
        </div>

        <div className="ls-search">
          <img src={assets.search_icon} alt="Search" />
          <input onChange={inputHandler} type="text" placeholder='Search here' />
        </div>
      </div>

      <div className="ls-list">
        {showSearch ? (
          user && (
            <div className='friends add-user' onClick={addChat}>
              <img
                src={user.avatar || assets.avatar_icon}
                alt=''
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = assets.avatar_icon; }}
              />
              <p>{user.name || user.username}</p>
            </div>
          )
        ) : (
          chatData?.map((item, index) => (
            <div onClick={() => setChat(item)} key={item.messageId || index} className={`friends ${!item.messageSeen && item.messageId !== messagesId ? 'border' : ''}`}>
              <img
                src={item.userData?.avatar || assets.avatar_icon}
                alt="Profile"
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = assets.avatar_icon; }}
              />
              <div>
                <p>{item.userData?.name || item.userData?.username}</p>
                <span>{item.lastMessage}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LeftSidebar;
