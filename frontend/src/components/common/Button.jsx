
function Button({
  children,
  onClick,
  type = "button",
  disabled = false,
  className = ""
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`common-button ${className}`}
    >
      {children}
    </button>
  );
}

export default Button;
