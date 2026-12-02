/* submit.js — sends a story to Realtime Database as "approved: false". You approve it in the Firebase console. */
$(function () {
  $("#story-form").on("submit", function (ev) {
    ev.preventDefault();
    var $msg = $("#form-msg");
    if (!db) { $msg.text("Could not reach the server."); return; }
    db.ref("stories").push({
      title: $("#f-title").val().trim(),
      text: $("#f-text").val().trim(),
      name: "",
      source: "",
      approved: false,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    }).then(function () {
      $("#story-form")[0].reset();
      $msg.text("Thank you. Your story will appear once it has been reviewed.");
    }).catch(function () { $msg.text("Sorry, that didn’t go through. Please try again."); });
  });
});
