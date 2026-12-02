       identification division.
       program-id. timing-harness.
       data division.
       working-storage section.


       01  ws-max-rows                 constant as 20.
       01  ws-max-cols                 constant as 80.
       01  ws-max-times-to-run         constant as 10.

       01  ws-times-to-run             pic 999 comp.

       01  ws-times-to-refresh         pic 999 comp.

       01  ws-start-time.
           05  ws-start-hour           pic 99.
           05  ws-start-min            pic 99.
           05  ws-start-sec            pic 99.
           05  ws-start-milli          pic 99.

       01  ws-start-time-calc.
           05  ws-start-sec-calc       pic 999.
           05  ws-start-milli-calc     pic 999.

       01  ws-end-time.
           05  ws-end-hour             pic 99.
           05  ws-end-min              pic 99.
           05  ws-end-sec              pic 99.
           05  ws-end-milli            pic 99.

       01  ws-end-time-calc.
           05  ws-end-sec-calc         pic 999.
           05  ws-end-milli-calc       pic 999.

       01  ws-time-diff                occurs 0 to 999 times
                                       depending on ws-times-to-run.
           05  ws-diff-hour            pic 99.
           05  ws-diff-min             pic 99.
           05  ws-diff-sec             pic 99.
           05  ws-diff-milli           pic 99.




       01  ws-time-diff-avg.
           05  ws-time-diff-hour-avg   pic 999.
           05  ws-time-diff-min-avg    pic 999.
           05  ws-time-diff-sec-avg    pic 999.
           05  ws-time-diff-milli-avg  pic 999.


       01  ws-time-diff-avg-disp.
           05  ws-time-diff-sec-avg-disp   pic 99.
           05  filler                      pic x value '.'.
           05  ws-time-diff-milli-avg-disp pic 99.



       01  ws-screen-position.
           05  ws-row-idx              pic 99.
           05  ws-col-idx              pic 99.

       01  ws-accept                   pic x.

       01  sys-call-val                pic 9(13).

       procedure division.
       main-procedure.
           perform varying ws-times-to-run
           from 1 by 1 until ws-times-to-run > ws-max-times-to-run
           evaluate ws-times-to-run
           when 1
               move "10000000" to ws-start-time
               move "10000005" to ws-end-time
           when 2
               move "10000095" to ws-start-time
               move "10000110" to ws-end-time
           when 3
               move "10005950" to ws-start-time
               move "10010020" to ws-end-time
           when 4
               move "10005990" to ws-start-time
               move "10010005" to ws-end-time
           when 5
               move "12345678" to ws-start-time
               move "12345699" to ws-end-time
           when 6
               move "10000050" to ws-start-time
               move "10000020" to ws-end-time
           when 7
               move "23595999" to ws-start-time
               move "00000001" to ws-end-time
           when 8
               move "10003000" to ws-start-time
               move "10003100" to ws-end-time
           when 9
               move "10001010" to ws-start-time
               move "10001240" to ws-end-time
           when 10
               move "10002080" to ws-start-time
               move "10002079" to ws-end-time
           end-evaluate
           perform compute-and-display-diff
           end-perform
           perform compute-and-display-average
           goback.

       compute-and-display-diff.

           move ws-start-sec to ws-start-sec-calc
           move ws-end-sec to ws-end-sec-calc

           move ws-start-milli to ws-start-milli-calc
           move ws-end-milli to ws-end-milli-calc

           if ws-start-milli-calc > ws-end-milli-calc then
               add 100 to ws-end-milli-calc
               subtract 1 from ws-end-sec-calc
           end-if

           compute ws-diff-milli(ws-times-to-run) =
                   ws-end-milli-calc - ws-start-milli-calc
           end-compute


           if ws-start-sec-calc > ws-end-sec-calc then
               add 60 to ws-end-sec-calc
           end-if


           compute ws-diff-sec(ws-times-to-run) =
                   ws-end-sec-calc - ws-start-sec-calc
           end-compute


           display "start " ws-start-time
           display "end   " ws-end-time
           display "diff  " ws-time-diff(ws-times-to-run)

           exit paragraph.


       compute-and-display-average.
           move zeros to ws-time-diff-avg

           perform varying ws-times-to-run
           from 1 by 1 until ws-times-to-run > ws-max-times-to-run
               display ws-time-diff(ws-times-to-run)

               add ws-diff-sec(ws-times-to-run) to ws-time-diff-sec-avg

               add ws-diff-milli(ws-times-to-run)
                   to ws-time-diff-milli-avg
               end-add

           end-perform

           display ws-time-diff-avg
           compute ws-time-diff-sec-avg =
               ws-time-diff-sec-avg / ws-max-times-to-run
           end-compute

           compute ws-time-diff-milli-avg =
               ws-time-diff-milli-avg / ws-max-times-to-run
           end-compute

           display ws-time-diff-avg

           move ws-time-diff-sec-avg to ws-time-diff-sec-avg-disp
           move ws-time-diff-milli-avg to ws-time-diff-milli-avg-disp

           display ws-time-diff-avg-disp



           exit paragraph.

       end program timing-harness.
