<template>
    <h3>Why we include actionability</h3>
    <p>It’s important to understand how a defender can take action to protect themselves against a specific
        technique. Depending on the number of publicly available detections and mitigations per technique, this
        allows the defender the ability respond to an incident faster, or to prevent the incident all together.
    </p>
    <h3>Finding Actionability</h3>
    <p>We broke down actionability into two categories: detections and mitigations. </p>
    <p>For detections, we reviewed several publicly available analytic resources and mapped each of them to
        ATT&CK. The repositories we used were <a href="https://github.com/elastic/detection-rules" target="_blank">Elastic</a>,
        <a href="https://github.com/SigmaHQ/sigma" target="_blank">Sigma HQ's
            rules</a>, and <a href="https://research.splunk.com/detections/" target="_blank">Splunk
            Detections</a>.
        Additionally, we leveraged the Detection Coverage Calculator (DCC) from Summitting the Pyramid to evaluate
        each detection's affiliated quality and assign it a quantitative score. With the DCC, detection quality is
        split between robustness, which is how difficult a detection signal is for an adversary to evade or manipulate,
        and precision, which is how well a detection signal distinguishes malicious behavior from benign activity.
    </p>
    <p>
        At the time of scoring, the DCC was limited in scope for analyzing every detection found in the repositories.
        To mitigate this, when we affiliated detection rules with their respective ATT&CK techniques, each detection
        received a baseline score of 0.5. We then leveraged the DCC on all scorable detections and added that score to
        the robustness and/or precision score. Since the DCC returns a value from 1 to 5, we affiliated a DCC score of
        1 with 0.05 and a DCC score of 5 with 0.95. By giving each rule a baseline score of 0.5 for both robustness and
        precision, we equivalently gave each detection a score of “3” per affiliation.
    </p>
    <p>
        This benefits the rules that are scorable from the DCC without penalizing the rules for whom mappings don't yet
        exist, and it also paves a way forward for us to ingest future rule scoring as the mappings are released instead
        of only looking at the count of rules. It also still allowed us to split out robustness and precision score per
        technique, again for future analysis.
    </p>
    <p>Finally, the overall detection scores were normalized on a scale of 0 to 1 with ceilings of 10.5.</p>

    <p>
        For mitigations, we leveraged mappings between ATT&CK techniques and CIS Controls and NIST SP 800-53 security
        controls. Rather than solely looking at the number of controls mapped to each technique, we wanted to account for
        differences in the breadth of coverage provided by those controls. By relying on raw control counts, each control
        contributes equally to a technique's score, regardless of how many other techniques it mitigates. By weighting
        controls based on their coverage, this allows us to account for the broader defensive value a control may provide,
        as implementing a single control could help a defender mitigate multiple techniques.
    </p>
    <p>
        To do this, we calculated the number of unique techniques each control mitigates and initially leveraged the
        framework-wide maximum to determine each control's respective weight. However, using the maximum allowed
        exceptionally broad controls to influence the weights of all other controls within that framework. To mitigate
        this, we established ceilings of 50 for CIS and 225 for NIST, both of which approximate the 95th percentile of
        their respective control coverage distributions.
    </p>
    <p>
        Each control received a weight between 0 and 1 based on the number of techniques it mitigates relative to its
        respective ceiling (this reduces the influence of exceptionally broad controls while preserving differences in coverage).
    </p>
    <p>
        Finally, the overall weighted mitigation scores were normalized on a scale of 0 to 1 using the maximum weighted
        technique score within each respective framework.
    </p>
    <p>
        There are a few limitations to this methodology. First, we did not search each repository to see if each analytic
        or control was still valid or if there were duplicates. Second, we did not differentiate for analytics that are
        similarly related. For instance, an analytic looking for Powershell executing an encoded command and one for Powershell
        executing Mimikatz would both count for T1053 (command and scripting interpreter). We tried to account for these
        limitations by setting upper bounds as well as leveraging the DCC for robustness and precision scoring. After a certain
        point, the value of each additional analytic and control does not provide the same value to the defender. Because of this,
        any detection weighted score over 10.5, CIS control over 50, or NIST control over 225 do not change the weighted list as
        mentioned earlier and as further discussed in the subsequent section.
    </p>

    <h3>Framing the Analysis</h3>
    <p>This approach is based on techniques for "Multiple-criteria decision-making."</p>
    <h4>Attribute Utilities</h4>
    <p>Each technique has two attributes for determining actionability: the number of available detections, and
        the number of available mitigations. In order to combine them into a single score, we'll need to
        normalize using a "utility" function $u$ for each of these attributes. This will map the value of an
        attribute to a number between 0 and 1 which indicates how much that value contributes to actionability.
    </p>
    <p>For simplicity and interpretability, we recommend using a piecewise linear utility function, like this:
    </p>
    <div>$$ {{ formula1 }} $$</div>

    <p>Here, $ x $ is the value of some attribute (ex: # mitigations), $ upper $ and $ lower $
        are the upper and lower "cutoffs" for that attribute. Values below the lower cutoff have zero
        utility,
        values above the upper cutoff have maximum utility.</p>

    <p>For example, if 130 detection methods are not much more "valuable" than 100, then we may consider
        specifying an upper cutoff of 100 for detections. Conversely, if 10 detection methods aren't much
        more
        valuable than 0 methods then we might set the lower cutoff to be 10. Moreover, using cutoffs like
        this
        will prevent cases where a technique has a very large number of detections but absolutely no
        mitigations
        might still get a high actionability score.
    </p>
    <p>[notes: upper cutoff should be no larger than the largest value for its attribute, and lower cutoff
        should
        be no lower than the smallest value for its attribute]</p>
    <p>Bottom line: For each attribute (# detections and # mitigations), set the lower cutoff to the
        smallest
        value that "usefully" contributes to actionability (default to the lowest value), and set the upper
        cutoff to the largest value that "usefully" contributes to actionability (default to something close
        to
        the largest value).</p>
    <p> These cutoffs need to be specified for multiple reasons:</p>
    <ul>
        <li>In order to combine mitigations and detections into a single function, they must both be on the
            same
            scale. If we were to scale them according to the smallest and largest values for each, then the
            scaling would be determined by the (likely double-counted) outliers</li>
        <li>Prevent a technique with no mitigations but many detections from receiving an inflated
            actionability
            score</li>
        <li>Prevent the weighting from changing when new data (potentially a very large outlier) gets added
        </li>
    </ul>
    <p>Examples of potential utility functions are illustrated below:</p>
    <div class="my-4">
        <img src="../assets/methodology/utility_examples.png" class="md:w-1/2 mx-auto"
            alt="line graph that visualizes different examples of the recommended piecewise utility function with lower and upper cutoffs used to normalize a technique's mitigation and detection score into a single number " />
    </div>
    <h4>Defining Attribute Weighting</h4>
    <p>We then define weights for each of the attributes to rank their importance. Once we have the weights
        defined, the Actionability score is computed as:</p>
    <div>$$ {{ actionabilityScore }} $$</div>

    <p> so in our case with number of detections and number of mitigations as our attributes, it will be:
    </p>
    <div>$$ {{ actionabilityFormula }} $$</div>
    <p>Where $x_{d}$ and $ x_{m}$ are the raw counts of detections and mitigations, $ w_{d} $ and $ w_{m} $ are
        their weights, and $u_{d} $ and $ u_{m} $ are their utility functions.
    </p>
    <p>Since we are using utility functions, we need to be careful with how we define the weights.</p>
    <p>Bottom line: to make sure the weights have a "physical" meaning, we will define them using weighting
        ratios</p>
    <div>$${{ formula2 }}$$</div>
    <p>If we want 1 mitigation to be worth 2 detections, then we'd set ${{ formula2 }}=2$. This method can
        be extended to problems with more than two attributes.
    </p>
    <h4>How to Get Weights from Weighting Ratios</h4>
    <p>The actionability formula is: ${{ actionabilityFormula }}$. If ${{ formula3 }}$ and ${{ formula4 }}$
        (i.e. they are both in the main "linear domain") then we can write this as:
    </p>
    <div>$$ {{ formula5 }} $$</div>
    <p>If we want each mitigation to be worth two detections, then we should set the $ w_{m} $ and $ w_{d} $
        so that the following relation is satisfied (if the ratio is changed, then you would change the 2
        here to whatever the new ratio is): ${{ formula6 }}$. The derivatives of A
        are: </p>
    <p class="text-center">${{ formula7 }}$ and ${{ formula8 }}$ </p>

    <p> When we plug these into the above relation, we see that the relation to be satisfied becomes
        ${{ formula9 }}$. So we can set ${{ formula10 }}$ and use the above relations to find a value for $
        w_{d}
        $.
    </p>
    <p class="text-center">${{ formula10 }}$ and ${{ formula11 }}$</p>
    <p>Then, to ensure actionability ranges from zero to one, we just need to normalize the weights so that they
        add up to one (i.e. we want $ w'_{d} + w'_{m} = 1 $.) We can do this by dividing each un-normalized
        weight by the sum of all weights: ${{ formula12 }}$ and ${{ formula13 }}$ where $w'_{m}$ and $w'_{d}$
        are the values of $w_{m}$ and $w_{d}$ before normalizing.
    </p>

    <h4>What if we have more than two attributes?</h4>
    <p>For actionability we may want to incorporate some weighting for the number of ATT&CK datasources each
        technique has. Furthermore, this method might be used for one of the other scores, which may have
        more
        than two attributes. It is not too difficult to generalize this to work with three or more
        attributes.
    </p>
    <p>Suppose we have 5 attributes, named a, b, c, d, and e, and each attribute has an upper and lower
        cutoff. The steps to defining their weights are:</p>
    <ol class="list-decimal pl-6">
        <li>Make a "hierarchy" of attributes by importance</li>
        <ul>
            <li>Example: $e > [a,b] > d > c$</li>
        </ul>
        <li>For each "level", define the weighting ratios</li>
        <ul>
            <li>Example: ${{ formula14 }}$</li>
        </ul>
        <li>Set highest level's weights to 1 and use ratios to set the weights for the lower levels
            according to ${{ formula15 }}$
        </li>
        <ul>
            <li>Example: $w_{e} := 1$, then ${{ formula16 }}$ and ${{ formula17 }}$, etc.</li>
        </ul>
        <li>Adjust the weights with each attribute's cutoffs according to ${{ formula18 }}$</li>
        <li>Adjust so the weights add up to one</li>
        <ul>
            <li>Let $S = w_{a}+...+w_{e}$. Then, set $w_{a}:=w_{a}/S$,..., $w_{e}:=w_{e}/S$</li>
        </ul>
    </ol>

    <p>This is a contour plot of actionability scores -- patches of the same color have (roughly) the same
        value
        of actionability</p>
    <ul>
        <li>Actionability ranges from zero to one. This will make things much easier when it comes time to
            combine the scores from actionability, chokepoint and so on.</li>
        <li>You can see that the highest score that a technique with no mitigations can have is about 0.45
        </li>
    </ul>
    <div class="my-4">
        <img src="../assets/methodology/actionability_with_utility.png" class="md:w-1/2 mx-auto"
            alt="scatterplot displaying number of detections on the x axis and number of mitigations on the y axis with actionability scores calculated from the actionability formula overlayed on top. Most techniques have an actionability score between 0 and 0.45" />
    </div>
    <p> Here's what actionability would look like if we didn't use utility functions to scale detections and
        mitigations. We can see that actionability is now unbounded, which will make things difficult to combine
        later on. Also, even if a technique has zero mitigations, it could still receive a high actionability
        score if its detections is high enough.</p>
    <div class="my-4">
        <img src="../assets/methodology/actionability_without_utility.png" class="md:w-1/2 mx-auto"
            alt="scatterplot displaying number of detections on the x axis and number of mitigations on the y axis with actionability scores overlayed on top. Since these scores have not been scaled with the utility function, actionability is unbounded and the highest value is 350 as opposed to 0. Most techniques have a score between o and 100." />
    </div>

</template>

<script lang="ts">
import { defineComponent } from "vue";
declare const MathJax: { typeset: () => void }
export default defineComponent({
    data() {
        return {
            formula1: '\\begin{equation*}\\mathrm{u(x)}=\\begin{cases}\\mathrm{0} & \\mathrm{x< lower}\\\\ \\mathrm{\\frac{x-lower}{upper-lower}} & \\mathrm{lower \\leq x \\leq upper}\\\\ \\mathrm{1} & \\mathrm{x >upper}\\end{cases}\\end{equation*}',
            actionabilityScore: '\\mathrm{A(x)=\\sum\\limits _{i} w_{i} \\cdot u_{i}( x_{i})}',
            actionabilityFormula: `\\begin{equation}
            \\mathrm{A( x_{d} ,x_{m}) \\ =\\ w_{d} \\cdot \\ u_{d}( \\ x_{d}) +w_{m} \\cdot \\ u_{m}( x_{m})}
            \\end{equation}`,
            formula2: `\\mathrm{ratio\\left(\\frac{mitigations}{detections}\\right)}`,
            formula3: '\\mathrm{lower_{d}  \\leq x_{d}  \\leq upper_{d}}',
            formula4: '\\mathrm{lower_{m}  \\leq x_{m}  \\leq upper_{m}}',
            formula5: '\\begin{equation*}\\mathrm{A( x_{d} ,x_{m}) \\ =w_{d} \\cdot \\frac{x\\mathrm{_{d}} -lower\\mathrm{_{d}}}{upper\\mathrm{_{d}} -lower\\mathrm{_{d}}} +\\ w_{m} \\cdot \\frac{x\\mathrm{_{m}} -lower\\mathrm{_{m}}}{upper\\mathrm{_{m}} -lower\\mathrm{_{m}}}}\\end{equation*}',
            formula6: '\\mathrm{\\frac{\\partial A}{\\partial x\\mathrm{_{m}}} \\ =\\ 2\\ \\cdot \\frac{\\partial A}{\\partial x\\mathrm{_{d}}}}',
            formula7: '\\mathrm{\\frac{\\partial A}{\\partial x\\mathrm{_{m}}}  = \\frac{w\\mathrm{_{m}}}{upper\\mathrm{_{m}} -lower\\mathrm{_{m}}}}',
            formula8: '\\mathrm{\\frac{\\partial A}{\\partial x\\mathrm{_{d}}}  = \\frac{w\\mathrm{_{d}}}{upper\\mathrm{_{d}} -lower\\mathrm{_{d}}}}',
            formula9: '\\mathrm{\\frac{w\\mathrm{_{m}}}{upper\\mathrm{_{m}} -lower\\mathrm{_{m}}}} =2\\mathrm{\\cdot \\frac{w\\mathrm{_{d}}}{upper\\mathrm{_{d}} -lower\\mathrm{_{d}}}}',
            formula10: '\\begin{equation*}\\mathrm{w_{m} := \\ 1}\\end{equation*}',
            formula11: '\\mathrm{w_{d} \\:=  \\frac{w\\mathrm{_{m}}}{2} \\cdot \\frac{upper\\mathrm{_{d}} -lower\\mathrm{_{d}}}{upper\\mathrm{_{m}} -lower\\mathrm{_{m}}}}',
            formula12: `\\begin{equation*}\\mathrm{w_{m} \\:= \\ \\frac{w'\\mathrm{_{m}}}{w'\\mathrm{_{m}} -w'\\mathrm{_{d}}}}\\end{equation*}`,
            formula13: `\\mathrm{\\ w_{d} \\:= \\ \\frac{w'\\mathrm{_{d}}}{w'\\mathrm{_{m}} -w'\\mathrm{_{d}}}}`,
            formula14: '\\begin{equation*}\\mathrm{ratio\\left(\\frac{e}{a}\\right) =ratio\\left(\\frac{e}{b}\\right) =2\\ ,\\ ratio\\left(\\frac{a}{d}\\right) =ratio\\left(\\frac{b}{d}\\right) =3\\ ,\\ \\text{and}\\ ratio\\left(\\frac{d}{c}\\right) =\\frac{3}{2}}\\end{equation*}',
            formula15: '\\begin{equation*}\\mathrm{w_{y} \\cdot ratio\\left(\\frac{x}{y}\\right)} =\\mathrm{w_{x}}\\end{equation*}',
            formula16: '\\mathrm{w_{a} \\cdot ratio\\left(\\frac{e}{a}\\right) =w_{e} \\Rightarrow \\ w_{a} := \\ \\frac{1}{2}}',
            formula17: '\\mathrm{\\ w_{b} := \\frac{1}{2}}',
            formula18: '\\begin{equation*}\\mathrm{w_{x} := \\frac{w\\mathrm{_{x}}}{upper\\mathrm{_{x}} -lower\\mathrm{_{x}}}}\\end{equation*}',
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