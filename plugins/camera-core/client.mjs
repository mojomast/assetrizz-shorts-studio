export default function registerPlugin(api) {
  for (const id of ["static", "pan", "zoom", "dolly", "push_in", "dutch", "follow", "shake"]) {
    api.registerCameraMove({ id, evaluate(shot) { return shot; } });
  }
}
