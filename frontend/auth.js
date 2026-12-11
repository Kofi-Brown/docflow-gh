import { supabase } from "./supabase-client.js";

const $ = (id) => document.getElementById(id);
let mode = new URLSearchParams(location.hash.slice(1)).get("type") === "recovery" ? "recovery" : "login";

// Always return authentication emails to the exact app origin that initiated the request.
// Add the production URL and local development URL to Supabase Auth's allowed redirect URLs.
const authReturnUrl = () => new URL("auth.html", window.location.href).toString();

function message(text, bad = false) {
  $("authMessage").textContent = text;
  $("authMessage").className = "form-message " + (bad ? "error" : "success");
}

function render() {
  const signup = mode === "signup";
  const recovery = mode === "recovery";
  $("authTitle").textContent = recovery ? "Choose a new password" : signup ? "Create your account" : "Welcome back";
  $("authSubtitle").textContent = recovery
    ? "Use a strong password you have not used before."
    : signup
      ? "Start creating professional business documents."
      : "Sign in to manage your business documents.";
  $("nameWrap").hidden = !signup;
  $("fullName").required = signup;
  $("emailWrap").hidden = recovery;
  $("email").required = !recovery;
  $("passwordWrap").hidden = false;
  $("password").autocomplete = signup || recovery ? "new-password" : "current-password";
  $("password").placeholder = recovery ? "New password (at least 8 characters)" : "At least 8 characters";
  $("confirmPasswordWrap").hidden = !recovery;
  $("confirmPassword").required = recovery;
  $("submitBtn").textContent = recovery ? "Save new password" : signup ? "Create account" : "Sign in";
  $("forgotBtn").hidden = signup || recovery;
  $("switchText").hidden = recovery;
  $("switchText").firstChild.textContent = signup ? "Already have an account? " : "New to DocFlow GH? ";
  $("switchMode").textContent = signup ? "Sign in" : "Create an account";
}

$("switchMode").addEventListener("click", () => {
  mode = mode === "login" ? "signup" : "login";
  message("");
  render();
});

$("forgotBtn").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) return message("Enter your email address first.", true);
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authReturnUrl()
  });
  message(error ? error.message : "If an account exists for that email, password reset instructions have been sent.", !!error);
});

$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const btn = $("submitBtn");
  btn.disabled = true;
  message("Please wait…");

  try {
    if (mode === "recovery") {
      const password = $("password").value;
      if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
      if (password !== $("confirmPassword").value) throw new Error("The passwords do not match.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut();
      mode = "login";
      $("authForm").reset();
      message("Your password has been updated. Sign in with your new password.");
      render();
      return;
    }

    const email = $("email").value.trim().toLowerCase();
    const password = $("password").value;
    const result = mode === "signup"
      ? await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: $("fullName").value.trim() },
            emailRedirectTo: authReturnUrl()
          }
        })
      : await supabase.auth.signInWithPassword({ email, password });

    if (result.error) throw result.error;
    if (mode === "signup" && !result.data.session) {
      message("Account created. Check your email and use the confirmation link to return to DocFlow GH, then sign in.");
    } else {
      location.href = "dashboard.html";
    }
  } catch (error) {
    message(error.message || "Authentication failed.", true);
  } finally {
    btn.disabled = false;
  }
});

supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    mode = "recovery";
    message("Enter and confirm your new password.");
    render();
  }
});

if (mode === "recovery") message("Enter and confirm your new password.");
const { data: { session } } = await supabase.auth.getSession();
if (session && mode !== "recovery") location.replace("dashboard.html");
render();
