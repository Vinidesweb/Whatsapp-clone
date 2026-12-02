import { useEffect, useState, useRef } from 'react';
import './App.css';
import Image from './assets/Perfil.webp';
import SendMessageIcon from './assets/send.png';
import Socket from 'socket.io-client';

const io = Socket(
  import.meta.env.VITE_SERVER_URL || 'http://localhost:4000'
);

function App() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [conversations, setConversations] = useState({});
  const [name, setName] = useState("");
  const [joined, setJoined] = useState(false);
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState("");
  const [pinnedUsers, setPinnedUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});

  const messagesEndRef = useRef(null);
  const selectedUserRef = useRef(null);

  useEffect(() => {
    const handleUsers = (users) => {
      setUsers(users);
    };

    const handlePrivateMessage = (message) => {
      const conversationId =
        message.senderId === io.id
          ? message.receiverId
          : message.senderId;

      setConversations((previousConversations) => ({
        ...previousConversations,
        [conversationId]: [
          ...(previousConversations[conversationId] || []),
          message
        ]
      }));

      if (message.senderId !== io.id) {
        setUnreadCounts((previousCounts) => {
          if (selectedUserRef.current?.id === message.senderId) {
            return previousCounts;
          }

          return {
            ...previousCounts,
            [message.senderId]: (previousCounts[message.senderId] || 0) + 1
          };
        });
      }
    };

    io.on("users", handleUsers);
    io.on("private-message", handlePrivateMessage);

    return () => {
      io.off("users", handleUsers);
      io.off("private-message", handlePrivateMessage);
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [conversations, selectedUser]);

  const handleJoin = () => {
    const username = name.trim();

    if (username) {
      io.emit("join", username);
      setName(username);
      setJoined(true);
    }
  };

  const handleJoinKeyDown = (e) => {
    if (e.key === "Enter") {
      handleJoin();
    }
  };

  const handleMessage = () => {
    if (message.trim() && selectedUser) {
      const newMessage = {
        receiverId: selectedUser.id,
        message: message.trim(),
        time: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit"
        })
      };

      io.emit("private-message", newMessage);
      setMessage("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleMessage();
    }
  };

  const handlePinConversation = (userId) => {
    setPinnedUsers((previousPinned) => {
      if (previousPinned.includes(userId)) {
        return previousPinned.filter((id) => id !== userId);
      }

      return [...previousPinned, userId];
    });
  };

  const handleSelectUser = (user) => {
    selectedUserRef.current = user;
    setSelectedUser(user);

    setUnreadCounts((previousCounts) => ({
      ...previousCounts,
      [user.id]: 0
    }));
  };

  if (!joined) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-icon">
            <span>W</span>
          </div>

          <h1>Bem-vindo ao WhatsApp</h1>
          <p>Digite seu nome para começar a conversar</p>

          <input
            className="login-input"
            type="text"
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={handleJoinKeyDown}
            autoFocus
          />
          <button className="login-button" onClick={handleJoin}>Entrar</button>
        </div>
      </div>
    );
  }

  return (
    <div className='container'>
      <div className='background'></div>

      <div className='chat-container'>
        <div className="chat-contacts">
          <div className="chat-options">
            <span className="contacts-title">Conversas</span>
          </div>

          {users
            .filter((user) => user.id !== io.id)
            .sort((a, b) => {
              const aPinned = pinnedUsers.includes(a.id);
              const bPinned = pinnedUsers.includes(b.id);

              return Number(bPinned) - Number(aPinned);
            })
            .map((user) => {
              const conversation = conversations[user.id] || [];
              const lastMessage = conversation[conversation.length - 1];

              return (
                <div
                  key={user.id}
                  className={`chat-item ${selectedUser?.id === user.id ? "selected-chat" : ""}`}
                  onClick={() => handleSelectUser(user)}
                >
                  <img
                    src={Image}
                    className="image-profile"
                    alt=""
                  />

                  <div className="title-chat-container">
                    <span className="title-message">
                      {user.name}
                    </span>

                    <span className="last-message">
                      {lastMessage
                        ? `${lastMessage.senderId === io.id ? "Você: " : ""}${lastMessage.message}`
                        : "Nenhuma mensagem"}
                    </span>
                  </div>

                  {lastMessage && (
                    <span className="conversation-time">
                      {lastMessage.time}
                    </span>
                  )}

                  {unreadCounts[user.id] > 0 && (
                    <span className="unread-badge">
                      {unreadCounts[user.id]}
                    </span>
                  )}
                  <button
                    className="pin-button"
                    title={pinnedUsers.includes(user.id) ? "Desafixar conversa" : "Fixar conversa"}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePinConversation(user.id);
                    }}
                  >
                    {pinnedUsers.includes(user.id) ? "📌" : "📍"}
                  </button>
                </div>
              );
            })}
        </div>
        <div className='chat-messages'>
          <div className="chat-options">
            {selectedUser && (
              <div className="chat-item">
                <img
                  src={Image}
                  className="image-profile"
                  alt=""
                />

                <div className="title-chat-container">
                  <span className="title-message">
                    {selectedUser.name}
                  </span>

                  <span className="last-message">
                    Online
                  </span>
                </div>
              </div>
            )}
          </div>
          
          <div className="chat-messages-area">
            {selectedUser &&
              (conversations[selectedUser.id] || []).map((message, index) => {
                const isMyMessage = message.senderId === io.id;

                return (
                  <div
                    key={index}
                    className={`message-container ${isMyMessage ? "right" : "left"}`}
                  >
                    <div className={`message-bubble ${isMyMessage ? "my-message" : "other-message"}`}>
                      <span className={`message-sender ${isMyMessage ? "my-sender" : "other-sender"}`}>
                        {isMyMessage ? "Você" : message.name}
                      </span>

                      <div className="message-content">
                        <span className="message-text">
                          {message.message}
                        </span>

                        <span className="message-time">
                          {message.time}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

            {!selectedUser && (
              <div className="no-chat-selected">
                Selecione um contato para iniciar uma conversa
              </div>
            )}

            <div ref={messagesEndRef}></div>
          </div>

          <div className="chat-input-area">
            <input
              className="chat-input"
              placeholder={selectedUser ? "Mensagem" : "Selecione um contato"}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={!selectedUser}
            />

            <img
              src={SendMessageIcon}
              alt="Enviar mensagem"
              className={`send-message-icon ${!selectedUser ? "disabled-send" : ""}`}
              onClick={handleMessage}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default App