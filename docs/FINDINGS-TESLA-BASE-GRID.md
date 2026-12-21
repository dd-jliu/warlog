# Tesla Electric Grid Lockdown: base target coverage

At baseline `2da1c72`, the base 501610–501615 family is separate from
Electric Grid Lockdown II (501650–501655). The source describes a
three-enemy rear-row attack for the base skill. The simulator compiles
only exact five-star 501615. In the fitted model its only positive
target weights are slots 3, 4 and 5, with zero Gorilla weight.
This is a weighted pool, not a separate selection rule.

Synthetic V4 and V4.1 traces agree. The fitted base skill first
dispatches at 9,090 ms and again at 19,090 ms (10,000 ms later). On the first dispatch
with front slots and a Gorilla still available, the four controlled
rear occupancy states yield three, two, one and zero hits. The
simulator does not fill vacancies using a front hero or Gorilla under
this model. These tests do not establish impact ordering or what the
game actually does when a rear slot is unavailable.

The same four previously opened ordinary v8 PvP reports (suffixes
64544, 06626, 10520 and 94835) contain five regular Tesla actors but no
carry in the base 501610–501615 family. They do not authenticate this
fitted behavior, and the reported target evidence for 501655 must not
be transferred to the base branch. Retain the current behavior until
an exact base carry is observed with original phase-1 target addresses
and verified rear occupancy before dispatch. Low variants separately
need their own admissible opening and repeat timing evidence.
