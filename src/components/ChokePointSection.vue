<template>
    <h3>Why we include choke points</h3>
    <p>Analyzing chokepoints can assist defenders to pinpoint critical techniques needed to be successful in an
        attack. These techniques serve as a common denominator amongst in otherwise disparate attacks. For
        instance, T1047 (WMI) can serve as a choke point because there are a many other techniques that can be
        executed after an adversary executes WMI. Defending against malicious WMI usage can limit the potential
        attack path that an adversary might have used.</p>

    <h3>Finding Choke Points</h3>
    <p>
        We broke choke points into two categories: breadth and depth. Breadth measures the diversity of ATT&CK
        techniques that precede and/or follow a given technique across modeled adversary activity. Techniques
        with greater breadth may represent potential choke points across otherwise distinct attack pathways.
        Depth provides insight into pre-conditions and post-conditions affiliated with attacker actions, and
        searches for commonalities across ATT&CK techniques at an implementation step level of granularity.
        Techniques with equivalent preconditions receive a higher score in this category, because they have similar
        invariant behavior and so the same defender actions can prevent both techniques from execution.
    </p>
    <p>
        To identify breadth relationships between ATT&CK techniques, structured Attack Flows were generated from
        cyber threat intelligence reports. We developed an automated process to reconstruct directed graphs and
        extract relationships between attack techniques, accounting for intermediate conditions and logical operators.
        Relationships were aggregated across the corpus to measure two attributes:
    </p>
    <ul>
        <li><b>Convergence:</b> The number of unique other techniques preceding a given technique.</li>
        <li><b>Divergence:</b> The number of unique other techniques following a given technique.</li>
    </ul>
    <p>
        Preceding and subsequent techniques refer to neighboring techniques within an Attack Flow, including those
        connected through intermediate conditions or logical operators, rather than all techniques occurring earlier or
        later in the flow. Repeated technique relationships and relationships with the technique itself are excluded
        from the unique before and after counts.
    </p>
    <p>
        Our analysis included 1,485 Attack Flow files, of which 1,170 contained attack actions. Across the corpus, we
        extracted 14,638 attack actions and 7,257 unique directed technique pairs. Each flow was mapped to its original
        CTI report to support traceability and validation.
    </p>
    <p>
        To find a technique's depth, we first began by enriching the implementation catalog from Summitting the Pyramid
        to include techniques from ATT&CK v20, as the prior invariant behavior research only looked at techniques up to v19.
        This allowed each technique to be broken into individual attacker actions required to execute the technique. From
        there, we identified pre-conditions and post-conditions affiliated with each attacker step. These conditions were
        assigned unique condition IDs, only repeated when the conditions were functionally equivalent. Out of 5,986 implementation
        steps, we identified 671 unique conditions, and were able to proceed with analysis from there.
    </p>

    <h4>Scoring Depth</h4>
    <p>
        Once the implementation catalog was enriched and Condition IDs were assigned, we removed condition outliers. This
        was intended to prevent very broad conditions, such as “file system exists” or “attacker acquires elevated privileges”,
        from receiving high behavior scores as they are unreasonable to suggest as defender priorities. For both pre-conditions
        and post-conditions, we calculated the outliers by the following equation:
    </p>
    <div>$${{ scoringDepthLowerFence }}$$</div>
    <div>$${{ scoringDepthUpperFence }}$$</div>

    <p>
        This immediately removed 230 conditions from scoring including “C-004: Network connection initiation has occurred”
        and “C-006: A process exists as a result of creation”.
    </p>
    <p>
        We then assigned a score to each remaining Condition ID by its prevalence across the catalog and normalized these
        scores on a scale of 0 to 1. These individual scores then got re-affiliated back to the implementation steps, and
        each technique’s step scores were combined. After combining the scores for each step, we re-calculated the outliers
        on a technique-wide basis instead of a condition-wide basis to identify a scoring ceiling, then normalized the final
        technique score on a scale of 0 to 1 once more. 
    </p>
    <p>
        In the end, 64% of cataloged techniques received a non-zero score.
    </p>

    <h4>Scoring Breadth</h4>
    <p>
        Building upon the existing choke point methodology, we normalize the preceding and subsequent technique counts using
        utility functions and assign equal weighting to convergence and divergence. An interquartile range (IQR) analysis was
        conducted to limit the influence of unusually high connectivity counts. Upper outlier fences were calculated using the
        third quartile plus 1.5 times the interquartile range, resulting in values of 37 for convergence and 35.125 for
        divergence. The first integer values above these fences were selected as the upper utility cutoffs of 38 preceding
        techniques and 36 subsequent techniques, with lower cutoffs of zero for both attributes.
    </p>
    <p>
        Counts reaching or exceeding their respective upper cutoffs receive a maximum utility of 1, while counts below these
        thresholds are normalized proportionally. Convergence and divergence utilities are each weighted at 0.5 and combined
        to produce a breadth score between 0 and 1.
    </p>
    <h5>
        General Scoring Equation
    </h5>
    <div>$${{ scoringBreadthGeneralEquation }}$$</div>
    <h5>
        Implemented Scoring Equation
    </h5>
    <div>$${{ scoringBreadthImplementedEquation }}$$</div>
    <p>
        Where:
        <ul>
            <li>B represents breadth score.</li>
            <li>$x_b$ and $x_a$ represent the number of unique other preceding and subsequent techniques, respectively.</li>
            <li>$u_b$ and $u_a$ represent the utility functions for convergence and divergence, respectively.</li>
            <li>$w_b$ and $w_a$ represent the weights assigned to convergence and divergence, each set to 0.5.</li>
        </ul>
    </p>

    <h3>Framing the Analysis</h3>
    <p>To help limit the scope of techniques to review, the team first looked at MITRE ATT&CK Tactics that could
        potentially produce low Choke Point confidence levels. Tactics at the beginning and end of a cyber kill
        chain would not have many before and after techniques to produce high probability of an effective attack
        flow. Techniques under the Reconnaissance and Resource Development Tactics received a baseline of 0:1 to
        indicate at least one technique would take place after them. Techniques under the Impact Tactic received
        a baseline of 1:0 indicating at least one technique had taken place prior to them. Impact techniques are
        scoped as the adversary's cumulative objective so follow-on techniques were not considered. All other
        Tactics received a 1:1 baseline as at least one technique would occur before and after their
        facilitation.</p>
    <p>The MITRE team considered choke point to be the middle technique where many other techniques could go
        into and come out of in an attack flow proceeding. </p>
    <div class="my-4">
        <img src="../assets/methodology/choke_point_success.png" class="md:w-1/2 mx-auto"
            alt="example of a choke point where six techniques all point to process injection as the next technique in an attack flow before moving on to another technique" />
        <p class="text-center italic mt-2">T1055: Process Injection Successful Choke Point</p>
    </div>
    <p><a href="https://attack.mitre.org/techniques/T1055/" target="_blank">T1055: Process Injection</a> is a
        great example of many techniques calling Process Injection as the next technique in succession for the
        cyber attack then proceeding to any number of other techniques afterwards.</p>
    <div class="my-4">
        <img src="../assets/methodology/choke_point_failure.png" class="md:w-1/3 mx-auto"
            alt="example of a failed choke point where one technique leads to another technique and does not have another technique afterwards." />
        <p class="text-center italic mt-2">T1491: Defacement Non-Successful Choke Point</p>
    </div>
    <p><a href="https://attack.mitre.org/techniques/T1491/" target="_blank">T1491: Defacement</a> is a great
        example of how only one technique could funnel into another and there wouldn’t be a following technique
        after Defacement.</p>
    <p>By utilizing the same equation as Actionability, this allows us to understand and interpret the
        confidence level of choke point and to set parameters. This method is much clearer to see what the
        inputs are and how changing them will change the output. This method also does not make any assumptions
        about the structure of the connections between techniques beyond the data that was initially used.</p>
    <p>The chokepoint formula for a technique is written as ${{ chokePoint1 }}$</p>
    <p> Here $x_{b}$ and $x_{a}$ are the number of before and after techniques for the technique in question,
        while $u_{b}$ and $u_{a}$ are their "utility" functions. Finally, $w_{b}$ and $w_{a}$ are the weights
        for before and after techniques, which are define further below using relative weighting ratios.
    </p>
    <h4>Breadth Utility Functions</h4>
    <p>For each potential chokepoint, we have two attributes: the number of before techniques it has, and the
        number of after techniques it has. In order to combine them, we define "utility" functions $u_{b}$ and
        $u_{a}$ for # before and # after, respectively. These functions define the "value" as:</p>
    <div>$${{ formula1 }}$$</div>
    <p>Where $ x $ is the value of some attribute (ex: # of before techniques), and $ upper $ and
        $ lower $ are the upper and lower "cutoffs" for that attribute. Values below the lower cutoff have
        zero utility, values above the upper cutoff have maximum utility. We set these to the smallest "useful"
        number of before or after techniques.
    </p>
    <p>[note: the upper cutoff should be no larger than the largest value for its attribute, and the lower
        cutoff should be no lower than the smallest value for its attribute.]</p>
    <p>Examples of potential utility functions are illustrated below:</p>
    <div class="my-4">
        <img src="../assets/methodology/utility_examples.png" class="md:w-1/2 mx-auto"
            alt="line graph that visualizes different examples of the recommended piecewise utility function with lower and upper cutoffs used to normalize a technique's mitigation and detection score into a single number " />
    </div>
    <h4>Breadth Attribute Weighting</h4>
    <p>We define the weights $w_{b}$ and $w_{a}$ by a "weighting ratio" which is set by asking how many after
        techniques is "worth" one before technique: ${{ chokePoint2 }}$ the number of after techniques worth one
        before technique.
    </p>
    <p>If you want them to be weighted equally, set this equal to 1. If you want before techniques to be worth
        1.2 after techniques, set this equal to 1.2. Below is how to go from this ratio to the actual weights
        $w_{b}$ and $w_{a}$.
    </p>
    <p>First, we find the un-normalized weights $w'_{b}$ and $w'_{a}$. Set</p>
    <div>$${{ chokePoint3 }}$$</div>

    <p>Then normalize so that they add up to 1 to get the actual weights: ${{ chokePoint4 }}$ </p>
    <p> Here is how the expression for $w'_{b}$ and $w'_{a}$ was derived:</p>
    <p>The chokepoint formula is ${{ chokePoint1 }}$. If ${{ chokePoint5 }}$ (i.e. they are both in the
        main "linear domain") then we can write this as:</p>
    <div>$${{ chokePoint6 }}$$</div>
    <p>In order to be weighted according to the ratio we specified, the weights $w_{b}$ and $w_{a}$ should be
        set so that the following relation is satisfied: ${{ chokePoint7 }}$</p>
    <p>The derivatives of $ C $ are: ${{ chokePoint8 }}$</p>
    <p>When we plug these into the above relation, we see that the relation to be satisfied becomes:</p>
    <div>$${{ chokePoint9 }}$$</div>
    <p> So we can set $w_{b} :=1$ and use the above relations to find a value for $w_{a}$.</p>
    <h3>Visualizing Breadth</h3>
    <p>For breadth, we can make a scatter plot of the number of before and after techniques among the potential chokepoints:
    </p>
    <div class="my-4">
        <img src="../assets/methodology/before_after_techniques.png" class="md:w-1/2 mx-auto"
            alt="Scatterplot mapping the number of techniques before on the x axis and the number of techniques after on the y axis. Most techniques that are possible chokepoints have more techniques before them than after" />
    </div>
    <p>And we can overlay this with a contour plot of the actual chokepoint function (patches of the same color
        have roughly the same chokepoint score)</p>
    <div class="my-4">
        <img src="../assets/methodology/chokepoint_with_utility.png" class="md:w-1/2 mx-auto"
            alt="Scatterplot mapping the number of techniques before on the x axis and the number of techniques after on the y axis with chokepoint scores overlayed on top. Most techniques have a chokepoint score below 0.45" />
    </div>
    <p>And we can compare this with a plot of what the chokepoint function would look like had we not used
        utility functions to scale the number of before and after techniques:</p>
    <div class="my-4">
        <img src="../assets/methodology/chokepoint_without_utility.png" class="md:w-1/2 mx-auto"
            alt="Scatterplot mapping the number of techniques before on the x axis and the number of techniques after on the y axis with chokepoint scores overlayed on top. Because it is not normalized by the utility function, chokepoint scores can range up to 30." />
    </div>
    <h3>Limitations</h3>
    <p>
       Breadth measures structural connectivity rather than confirmed defensive effectiveness. Frequently observed techniques may accumulate more unique relationships, even though frequency is not directly incorporated into the scoring formula. The accuracy and completeness of these relationships also depend on the source CTI reports and the Attack Flow generation process. Additionally, the selected utility cutoffs result in some highly connected techniques receiving identical breadth scores. 
    </p>
    <p>
        For depth, we were limited by the invariant behavior research state. We found that even after quantitatively accounting for outliers, remaining scorable conditions still ran the risk of being too broad. Additionally, only 64% of cataloged techniques were scored, which accounts for approximately half of all ATT&CK techniques as of December 2026. This is because the implementation catalog is limited by techniques identified by MITRE ATT&CK STIX data and Red Canary Atomic Red Team repository for atomic tests, and some techniques were not able to be broken into their individual implementations. As such, by default depth is not considered in the choke point equation, but the scoring data is available on our GitHub for defender analysis.
    </p>
    <p>
        Additionally, we had to manually identify Reconnaissance and Impact techniques post-scoring to ensure that these techniques would not be considered choke points, as many other techniques may converge into, diverge from, or have behavioral overlap with these techniques while not functionally being choke points. 
    </p>
</template>
<script lang="ts">
import { defineComponent } from "vue";
declare const MathJax: { typeset: () => void }
export default defineComponent({
    data() {
        return {
            formula1: '\\begin{equation*}\\mathrm{u(x)}=\\begin{cases}\\mathrm{0} & \\mathrm{x< lower}\\\\ \\mathrm{\\frac{x-lower}{upper-lower}} & \\mathrm{lower \\leq x \\leq upper}\\\\ \\mathrm{1} & \\mathrm{x >upper}\\end{cases}\\end{equation*}',
            chokePoint1: '\\begin{equation}\\mathrm{C( x_{b} ,x_{a})=\\ w_{b} \\cdot \\ u_{d}( \\ x_{b}) +w_{a} \\cdot \\ u_{a}( x_{a})}\\end{equation}',
            chokePoint2: '\\begin{equation*}\\mathrm{ratio\\left(\\frac{before}{after}\\right) := }\\end{equation*}',
            chokePoint3: "\\mathrm{w'_{b} := 1 \\text{ and }\\ w'_{a} := \\frac{w'\\mathrm{_{b}}}{\\mathrm{ratio\\left(\\frac{before}{after}\\right)}} \\cdot \\frac{upper\\mathrm{_{after}} -lower\\mathrm{_{after}}}{upper\\mathrm{_{before}} -lower\\mathrm{_{before}}}}",
            chokePoint4: "\\mathrm{ w_{b} :=  \\frac{w'\\mathrm{_{b}}}{w'\\mathrm{_{b}} -w'\\mathrm{_{a}}} \\text{ and } w_{a} :=  \\frac{w'\\mathrm{_{a}}}{w'\\mathrm{_{a}} -w'\\mathrm{_{b}}}}",
            chokePoint5: "\\mathrm{ lower_{b} \\leq x_{b} \\leq upper_{b} \\text{ and } lower_{a} \\leq x_{a} \\leq upper_{a}}",
            chokePoint6: '\\mathrm{C( x_{b} ,x_{a})  = w_{b} \\cdot \\frac{x\\mathrm{_{b}} -lower\\mathrm{_{b}}}{upper\\mathrm{_{b}} -lower\\mathrm{_{b}}}} +\\mathrm{ w_{a} \\cdot \\frac{x\\mathrm{_{a}} -lower\\mathrm{_{a}}}{upper\\mathrm{_{a}} -lower\\mathrm{_{a}}}}',
            chokePoint7: '\\mathrm{\\frac{\\partial C}{\\partial x\\mathrm{_{b}}}  =ratio\\left(  \\frac{before}{after}\\right) \\cdot \\frac{\\partial C}{\\partial x\\mathrm{_{b}}}}',
            chokePoint8: '\\mathrm{\\frac{\\partial C}{\\partial x\\mathrm{_{b}}}  = \\frac{w\\mathrm{_{b}}}{upper\\mathrm{_{b}} -lower\\mathrm{_{b}}} \\text{ and } \\frac{\\partial C}{\\partial x\\mathrm{_{a}}}  = \\frac{w\\mathrm{_{a}}}{upper\\mathrm{_{a}} -lower\\mathrm{_{a}}}}',
            chokePoint9: '\\begin{equation*}\\mathrm{ \\frac{w\\mathrm{_{b}}}{upper\\mathrm{_{b}} -lower\\mathrm{_{b}}} =ratio\\left(  \\frac{before}{after}\\right)\\cdot \\frac{w\\mathrm{_{a}}}{upper\\mathrm{_{a}} -lower\\mathrm{_{a}}} }\\end{equation*}',
            scoringDepthLowerFence: '\\text{Lower Fence: } Q_1 - (1.5 \\times \\text{IQR})',
            scoringDepthUpperFence: '\\text{Upper Fence: } Q_3 + (1.5 \\times \\text{IQR})',
            scoringBreadthGeneralEquation: 'B(x_b, x_a) = w_bu_b(x_b) + w_au_a(x_a)',
            scoringBreadthImplementedEquation: 'B = 0.5min(1, x_b/38) + 0.5min(1, x_a/36)'
        };
    },
    mounted() {
        MathJax.typeset()
    }
});
</script>

<style scoped>
h3 {
    @apply uppercase font-bold text-lg mt-3 mb-0
}

h4 {
    @apply uppercase font-bold
}

ul {
    @apply list-disc ml-6 mb-4
}

ol {
    @apply mb-4
}

ul p {
    @apply pl-4
}

a {
    @apply text-ctid-blue hover:underline
}

p {
    @apply mb-2
}
</style>
