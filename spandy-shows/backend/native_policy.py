"""Turn native launch-policy failures into a terminal, actionable diagnostic."""
import re

MESSAGE = (
    'Windows Application Control (including Smart App Control) blocked the compiled C/C++ program. '
    'Your source code was not executed. Check Windows Security > App & browser control > '
    'Smart App Control settings. On a managed device, ask your administrator about the policy. '
    'On a personal device, changing this protection is your decision and affects other apps too. '
    'You can continue using the available Python or Java engine. Spandy Shows does not change security settings.'
)

def blocked(error):
    if getattr(error,'winerror',None) in (4551,1260,577):return True
    return bool(re.search(r'\b4551\b|0x800711c7|0xc0e90002|application control policy|system.integrity.policy|blocked by (?:a )?(?:group|security) policy',str(error),re.I))

class PolicyBlocked(RuntimeError):pass
