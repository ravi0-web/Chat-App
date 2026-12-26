import assets from '../../assets/assets'
import React, { useContext,useEffect,useState } from 'react'
import './ChatBox.css'
import { AppContext } from '../../context/AppContext'
import { arrayUnion, doc, getDoc, onSnapshot, updateDoc } from 'firebase/firestore'
import { db } from '../../config/firebase'
import { toast } from 'react-toastify'
import upload from '../../lib/upload'
const ChatBox = () => {
  const { chatuser, userData, messagesId, messages, setMessages, chatVisible, setChatVisible, profileVisible, setProfileVisible } = useContext(AppContext)
  const avatarFallback = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = assets.avatar_icon;
  };
  const [input,setInput]=useState("");
  const sendMessage = async () => {
    try {
      const text = input.trim();
      if (!text || !messagesId) return;

      setInput("");
      await updateDoc(doc(db, 'messages', messagesId), {
        messages: arrayUnion({
          sId: userData.id,
          text,
          createdAt: new Date(),
        }),
      });

      const userIDs = [chatuser.rId, userData.id];
      for (const id of userIDs) {
        const userChatsRef = doc(db, 'chats', id);
        const userChatsSnapshot = await getDoc(userChatsRef);
        if (!userChatsSnapshot.exists()) continue;

        const chatData = [...(userChatsSnapshot.data().chatData || [])];
        const chatIndex = chatData.findIndex((c) => c.messageId === messagesId);
        if (chatIndex === -1) continue;

        chatData[chatIndex] = {
          ...chatData[chatIndex],
          lastMessage: text.slice(0, 30),
          updatedAt: Date.now(),
          ...(chatData[chatIndex].rId === userData.id ? { messageSeen: false } : {}),
        };
        await updateDoc(userChatsRef, { chatData });
      }
    } catch (error) {
      console.error(error);
      toast.error(error.message);
    }
    setInput("")
  };
   
  const sendImage = async (e) => {
    const fileInput = e.currentTarget;
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!messagesId) {
      toast.error('Open a chat before sending an image.');
      fileInput.value = '';
      return;
    }

    try {
      const fileUrl = await upload(file);
      if (fileUrl) {
        await updateDoc(doc(db, 'messages', messagesId), {
          messages: arrayUnion({
            sId: userData.id,
            image: fileUrl,
            createdAt: new Date(),
          }),
        });

        const userIDs = [chatuser.rId, userData.id];
        for (const id of userIDs) {
          const userChatsRef = doc(db, 'chats', id);
          const userChatsSnapshot = await getDoc(userChatsRef);
          if (!userChatsSnapshot.exists()) continue;

          const chatData = [...(userChatsSnapshot.data().chatData || [])];
          const chatIndex = chatData.findIndex((c) => c.messageId === messagesId);
          if (chatIndex === -1) continue;

          chatData[chatIndex] = {
            ...chatData[chatIndex],
            lastMessage: 'Image',
            updatedAt: Date.now(),
            ...(chatData[chatIndex].rId === userData.id ? { messageSeen: false } : {}),
          };
          await updateDoc(userChatsRef, { chatData });
        }
      }
    } catch (error) {
      console.error('Failed to send image:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to send image.');
    } finally {
      fileInput.value = '';
    }
  }
  const converTimestamp = (timestamp) => {
    if (!timestamp?.toDate) return "";
    const date = timestamp.toDate();
    const hour = date.getHours();
    const minute = String(date.getMinutes()).padStart(2, "0");
    const period = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:${minute} ${period}`;
  }
  useEffect(() => {
    if (!messagesId) return;
    const unSub = onSnapshot(
      doc(db, 'messages', messagesId),
      (res) => {
        const msgs = [...(res.data()?.messages || [])].reverse();
        setMessages(msgs);
      },
      (error) => {
        console.error('Failed to load messages:', error);
      }
    );
    return () => unSub();
  }, [messagesId, setMessages])
  return chatuser ? (
    <div className={`chat-box ${!chatVisible || profileVisible ? "mobile-hidden" : ""}`}>
      <div className="chat-user">
        <img onClick={() => setProfileVisible(true)} src={chatuser.userData?.avatar || assets.avatar_icon} onError={avatarFallback} alt="" />
        <p onClick={() => setProfileVisible(true)}>{chatuser.userData?.name || chatuser.userData?.username} {Date.now() - (chatuser.userData?.lastSeen?.toMillis?.() ?? chatuser.userData?.lastSeen) <= 70000 ? <img className='dot' src={assets.green_dot} alt="" /> : null}</p>
        <img onClick={() => setProfileVisible(true)} src={assets.help_icon} alt="Info" className="help" />
        <img onClick={() => setChatVisible(false)} src={assets.arrow_icon} alt="Back" className="arrow" />
      </div>
      <div className="chat-msg">
        {messages.map((msg, index) => {
          const sentByUser = msg.sId === userData?.id;
          const senderAvatar = sentByUser
            ? userData?.avatar
            : chatuser.userData?.avatar;

          return (
            <div className={sentByUser ? "s-msg" : "r-msg"} key={msg.createdAt?.seconds ? `${msg.createdAt.seconds}-${index}` : `${msg.text}-${index}`}>
              <div className="msg-content">
                {msg.image
                  ? <img className="message-image" src={msg.image} alt="" />
                  : msg.text && <p className="msg">{msg.text}</p>}
                <p className="msg-time">{converTimestamp(msg.createdAt)}</p>
              </div>
              <div>
                <img
                  src={senderAvatar || assets.avatar_icon}
                  onError={avatarFallback}
                  alt=""
                  className="msg-avatar"
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="chat-input">
        <input
          onChange={(e) => setInput(e.target.value)}
          value={input}
          type="text"
          placeholder='Send a message'
          onKeyDown={(e) => {
            if (e.key === 'Enter') sendMessage();
          }}
        />
        <input onChange={sendImage} type="file" id='image' accept='image/png,image/jpeg,image/webp,image/gif' hidden />
        <label htmlFor="image">
          <img src={assets.gallery_icon} alt="" />
        </label>
        <img onClick={sendMessage} src={assets.send_button} alt="" />
      </div>
    </div>
  ) : (
    <div className={`chat-welcome ${!chatVisible || profileVisible ? "mobile-hidden" : ""}`}>
    <img src={assets.logo_icon} alt="" />
    <p>Chat anytime,anywhere</p>
  </div>
  )
}

export default ChatBox
